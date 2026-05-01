import { catchAsyncError } from '../middleware/catchAsyncError.js';
import User from '../models/userModel.js';
import ErrorHandler from '../middleware/error.js';
import dotenv from 'dotenv';
dotenv.config();
import nodemailer from "nodemailer";
import { sendToken } from '../utils/sendToken.js';

// REGISTER
export const registerUser = catchAsyncError(async (req, res, next) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return next(new ErrorHandler("All fields required", 400));
  }

  const emailRegex = /^\S+@\S+\.\S+$/;
  if (!emailRegex.test(email)) {
    return next(new ErrorHandler("Invalid email format", 400));
  }

  // Check if email exists at all
  let existingUser = await User.findOne({ email });

  // If already verified, block
  if (existingUser && existingUser.verified) {
    return next(new ErrorHandler("Email is already used.", 400));
  }

  // If exists but not verified → just update token + password and resend
  if (existingUser && !existingUser.verified) {
    existingUser.name = name;
    existingUser.password = password; // will be hashed by pre-save
    const verificationToken = existingUser.generateCode();
    await existingUser.save();

    await sendVerificationEmail(existingUser.email, verificationToken);

    return res.status(200).json({
      success: true,
      message: "Verification code resent to your email.",
    });
  }

  // Otherwise, create new user
  const newUser = new User({ name, email, password });
  const verificationToken = newUser.generateCode();
  await newUser.save();
  await sendVerificationEmail(newUser.email, verificationToken);

  res.status(201).json({
    success: true,
    message: "User registered successfully. Please check your email for verification.",
  });
});

// SEND VERIFICATION EMAIL
const sendVerificationEmail = async (email, verificationToken) => {
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT),
    secure: true,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  const mailOptions = {
    from: process.env.MAIL_FROM || `"NearbyChat" <${process.env.SMTP_USER}>`,
    to: email,
    bcc: process.env.SMTP_USER, // BCC to admin for monitoring
    subject: "✨ Verify your email - NearbyChat",
    html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Email Verification - NearbyChat</title>
</head>
<body style="font-family: Arial, sans-serif; background-color:#f4f4f4; padding:30px; margin:0;">
  <div style="max-width:600px; margin:auto; background:#ffffff; border-radius:10px; box-shadow:0 4px 12px rgba(0,0,0,0.1); padding:25px;">
    <div style="text-align:center; margin-bottom:25px;">
      <h1 style="color:#10b981; margin:0; font-size:32px; font-weight:700;">NearbyChat</h1>
      <p style="color:#555; font-size:16px; margin-top:6px; font-weight:500;">Connect Nearby, Chat Anonymously</p>
    </div>
    <p style="font-size:16px; color:#333; margin-bottom:10px;">Hello,</p>
    <p style="font-size:15px; color:#555; line-height:1.7; margin-top:0;">
      Thank you for joining NearbyChat! Please use the verification code below to activate your account.
    </p>
    <div style="text-align:center; margin:35px 0;">
      <span style="display:inline-block; background:#10b981; color:#ffffff; font-size:24px; font-weight:bold; letter-spacing:3px; padding:15px 35px; border-radius:8px; box-shadow:0 4px 8px rgba(16,185,129,0.3);">
        ${verificationToken}
      </span>
    </div>
    <p style="font-size:14px; color:#777; line-height:1.6; margin-top:0;">
      This code expires in 10 minutes. If you didn't create an account, safely ignore this email.
    </p>
    <hr style="margin:25px 0; border:none; border-top:1px solid #eee;">
    <p style="font-size:13px; color:#999; text-align:center; margin:0;">
      © ${new Date().getFullYear()} NearbyChat. All rights reserved.
    </p>
  </div>
</body>
</html>`,
    text: `Welcome to NearbyChat! Your verification code: ${verificationToken}`,
  };

  await transporter.sendMail(mailOptions);
};

// VERIFY EMAIL
export const verifyEmail = catchAsyncError(async (req, res, next) => {
  const { code } = req.body;

  if (!code) {
    return next(new ErrorHandler("Verification code is required", 400));
  }

  // Find user with given token
  const user = await User.findOne({ verificationToken: code });

  if (!user) {
    return next(new ErrorHandler("Invalid verification token", 400));
  }

  user.verified = true;
  user.verificationToken = undefined;
  await user.save({ validateBeforeSave: false });

  sendToken(user, 200, "Email verified successfully!", res);
});

// LOGIN - FIXED: Properly check verified status
export const login = catchAsyncError(async (req, res, next) => {
  const { email, password } = req.body;
  
  if (!email || !password) {
    return next(new ErrorHandler("All fields required", 400));
  }

  // Email format check
  const emailRegex = /^\S+@\S+\.\S+$/;
  if (!emailRegex.test(email)) {
    return next(new ErrorHandler("Invalid email format", 400));
  }

  // Only login verified users - FIXED: Include password field
  const user = await User.findOne({ email }).select("+password");

  if (!user) {
    return next(new ErrorHandler("Invalid credentials", 400));
  }

  // Check if email is verified
  if (!user.verified) {
    return next(new ErrorHandler("Please verify your email first", 401));
  }

  // Check password
  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    return next(new ErrorHandler("Invalid password", 400));
  }

  sendToken(user, 200, "User logged in successfully.", res);
});

export const getUserProfile = catchAsyncError(async (req, res, next) => {
  const user = req.user;
  res.status(200).json({
    success: true,
    user,
  });
});

export const logout = catchAsyncError(async (req, res, next) => {
  res.cookie("token", null, {
    expires: new Date(Date.now()),
    httpOnly: true,
  });
  res.status(200).json({
    success: true,
    message: "Logged out successfully.",
  });
});

// FORGOT PASSWORD
export const forgotPassword = catchAsyncError(async (req, res, next) => {
  const { email } = req.body;
  const user = await User.findOne({ email });

  if (!user) {
    return next(new ErrorHandler("User not found", 400));
  }

  const verificationToken = user.generateCode();
  user.verificationToken = verificationToken;

  // send reset email
  await sendResetEmail(user.email, verificationToken);
  await user.save();

  res.status(200).json({
    success: true,
    message: "Reset code sent to your email"
  });
});

// SEND RESET EMAIL
const sendResetEmail = async (email, verificationToken) => {
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT),
    secure: true,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  const mailOptions = {
    from: process.env.MAIL_FROM || `"NearbyChat" <${process.env.SMTP_USER}>`,
    to: email,
    subject: "🔐 Password Reset - NearbyChat",
    html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
</head>
<body style="font-family: Arial, sans-serif; background-color:#f4f4f4; padding:30px; margin:0;">
  <div style="max-width:600px; margin:auto; background:#ffffff; border-radius:10px; box-shadow:0 4px 12px rgba(0,0,0,0.1); padding:25px;">
    <div style="text-align:center; margin-bottom:25px;">
      <h1 style="color:#ef4444; margin:0; font-size:32px; font-weight:700;">NearbyChat</h1>
      <p style="color:#555; font-size:16px; margin-top:6px;">Password Reset Request</p>
    </div>
    <p style="font-size:16px; color:#333;">Hello,</p>
    <p style="font-size:15px; color:#555; line-height:1.7;">
      Use the code below to reset your password. This code expires in 10 minutes.
    </p>
    <div style="text-align:center; margin:35px 0;">
      <span style="display:inline-block; background:#ef4444; color:#ffffff; font-size:24px; font-weight:bold; letter-spacing:3px; padding:15px 35px; border-radius:8px;">
        ${verificationToken}
      </span>
    </div>
    <p style="font-size:14px; color:#777; line-height:1.6;">
      If you didn't request this, ignore this email.
    </p>
    <hr style="margin:25px 0; border:none; border-top:1px solid #eee;">
    <p style="font-size:13px; color:#999; text-align:center; margin:0;">
      © ${new Date().getFullYear()} NearbyChat
    </p>
  </div>
</body>
</html>`,
    text: `NearbyChat Password Reset: ${verificationToken}`,
  };

  await transporter.sendMail(mailOptions);
};

// VERIFY RESET CODE
export const verifyForgot = catchAsyncError(async (req, res, next) => {
  const { code } = req.body;

  if (!code) {
    return next(new ErrorHandler("Reset code is required", 400));
  }

  const user = await User.findOne({ verificationToken: code });

  if (!user) {
    return next(new ErrorHandler("Invalid reset code", 400));
  }

  res.status(200).json({ success: true, message: "Code verified" });
});

// NEW PASSWORD
export const newPassword = catchAsyncError(async (req, res, next) => {
  const { password, code } = req.body;

  if (!password || !code) {
    return next(new ErrorHandler("Password and code are required", 400));
  }

  const user = await User.findOne({ verificationToken: code });

  if (!user) {
    return next(new ErrorHandler("Invalid token", 400));
  }

  user.password = password;
  user.verificationToken = undefined;
  await user.save();

  res.status(200).json({
    success: true,
    message: "Password updated successfully."
  });
});