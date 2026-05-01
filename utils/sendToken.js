export const sendToken = (user, statusCode, message, res) => {
  const token = user.generateAuthToken();

  // Build user object for response - include nickname if available
  const userResponse = {
    _id: user._id,
    name: user.name,
    email: user.email,
    verified: user.verified,
    nickname: user.nickname || null,
    gender: user.gender || null,
    isOnline: user.isOnline,
    createdAt: user.createdAt,
  };

  res
    .status(statusCode)
    .cookie("token", token, {
      expires: new Date(
        Date.now() + process.env.COOKIE_EXPIRE * 24 * 60 * 60 * 1000
      ),
      secure: process.env.NODE_ENV === "production",
      httpOnly: true,
      sameSite: "Lax",
    })
    .json({
      success: true,
      user: userResponse,
      message,
      token,
    });
};
