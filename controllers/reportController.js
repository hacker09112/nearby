// import { catchAsyncError } from '../middleware/catchAsyncError.js';
// import User from '../models/userModel.js';
// import Report from '../models/reportModel.js';
// import ErrorHandler from '../middleware/error.js';
// import Chat from '../models/chatModel.js';  // ✅ Add this import
// import Message from '../models/messageModel.js';  // ✅ Add this import
// /**
//  * Report a user
//  * POST /api/report
//  */
// export const reportUser = catchAsyncError(async (req, res, next) => {
//   const { reportedId, reason, description } = req.body;

//   if (!reportedId || !reason) {
//     return next(new ErrorHandler("Reported user ID and reason are required", 400));
//   }

//   if (req.user._id.toString() === reportedId) {
//     return next(new ErrorHandler("You cannot report yourself", 400));
//   }

//   const reportedUser = await User.findById(reportedId);
//   if (!reportedUser) {
//     return next(new ErrorHandler("User not found", 404));
//   }

//   const report = await Report.create({
//     reporterId: req.user._id,
//     reportedId,
//     reason,
//     description: description || '',
//   });

//   res.status(201).json({
//     success: true,
//     message: "Report submitted successfully",
//     report,
//   });
// });

// /**
//  * Block a user
//  * POST /api/report/block
//  */
// // export const blockUser = catchAsyncError(async (req, res, next) => {
// //   const { userId } = req.body;

// //   if (!userId) {
// //     return next(new ErrorHandler("User ID is required", 400));
// //   }

// //   if (req.user._id.toString() === userId) {
// //     return next(new ErrorHandler("You cannot block yourself", 400));
// //   }

// //   const userToBlock = await User.findById(userId);
// //   if (!userToBlock) {
// //     return next(new ErrorHandler("User not found", 404));
// //   }

// //   const user = await User.findById(req.user._id);

// //   if (user.blockedUsers.includes(userId)) {
// //     return next(new ErrorHandler("User is already blocked", 400));
// //   }

// //   user.blockedUsers.push(userId);
// //   await user.save();

// //   res.status(200).json({
// //     success: true,
// //     message: "User blocked successfully",
// //   });
// // });




// // Backend - controllers/reportController.js
// export const blockUser = catchAsyncError(async (req, res, next) => {
//   const { userId } = req.body;
//   const currentUserId = req.user._id;

//   if (!userId) {
//     return next(new ErrorHandler("User ID is required", 400));
//   }

//   if (userId === currentUserId.toString()) {
//     return next(new ErrorHandler("You cannot block yourself", 400));
//   }

//   const userToBlock = await User.findById(userId);
//   if (!userToBlock) {
//     return next(new ErrorHandler("User not found", 404));
//   }

//   const currentUser = await User.findById(currentUserId);

//   // Add to blocked list if not already blocked
//   if (!currentUser.blockedUsers.includes(userId)) {
//     currentUser.blockedUsers.push(userId);
//     await currentUser.save();
//   }

//   // ✅ Delete all chats between these users
//   const chats = await Chat.find({
//     participants: { $all: [currentUserId, userId] },
//     isActive: true
//   });

//   for (const chat of chats) {
//     chat.isActive = false;
//     await chat.save();
//     // Delete all messages in this chat
//     await Message.deleteMany({ chatId: chat._id });
//   }

//   res.status(200).json({
//     success: true,
//     message: "User blocked and chats deleted successfully"
//   });
// });



// /**
//  * Unblock a user
//  * POST /api/report/unblock
//  */
// export const unblockUser = catchAsyncError(async (req, res, next) => {
//   const { userId } = req.body;

//   if (!userId) {
//     return next(new ErrorHandler("User ID is required", 400));
//   }

//   const user = await User.findById(req.user._id);

//   if (!user.blockedUsers.includes(userId)) {
//     return next(new ErrorHandler("User is not blocked", 400));
//   }

//   user.blockedUsers = user.blockedUsers.filter(
//     (id) => id.toString() !== userId
//   );
//   await user.save();

//   res.status(200).json({
//     success: true,
//     message: "User unblocked successfully",
//   });
// });

// /**
//  * Get blocked users list
//  * GET /api/report/blocked
//  */
// export const getBlockedUsers = catchAsyncError(async (req, res, next) => {
//   const user = await User.findById(req.user._id).populate(
//     'blockedUsers',
//     '_id nickname gender'
//   );

//   res.status(200).json({
//     success: true,
//     blockedUsers: user.blockedUsers,
//   });
// });

// backend/src/controllers/reportController.js
import { catchAsyncError } from '../middleware/catchAsyncError.js';
import User from '../models/userModel.js';
import Report from '../models/reportModel.js';
import Chat from '../models/chatModel.js';
import Message from '../models/messageModel.js';
import ErrorHandler from '../middleware/error.js';

/**
 * Report a user - PREVENT DUPLICATES
 * POST /api/report
 */
export const reportUser = catchAsyncError(async (req, res, next) => {
  const { reportedId, reason, description } = req.body;
  const reporterId = req.user._id;

  if (!reportedId || !reason) {
    return next(new ErrorHandler("Reported user ID and reason are required", 400));
  }

  if (reporterId.toString() === reportedId) {
    return next(new ErrorHandler("You cannot report yourself", 400));
  }

  const reportedUser = await User.findById(reportedId);
  if (!reportedUser) {
    return next(new ErrorHandler("User not found", 404));
  }

  // ✅ Check if already reported
  const existingReport = await Report.findOne({
    reporterId,
    reportedId
  });

  if (existingReport) {
    return next(new ErrorHandler("You have already reported this user", 400));
  }

  const report = await Report.create({
    reporterId,
    reportedId,
    reason,
    description: description || '',
  });

  res.status(201).json({
    success: true,
    message: "Report submitted successfully",
    report,
  });
});

/**
 * Block a user - Also delete chats
 * POST /api/report/block
 */
export const blockUser = catchAsyncError(async (req, res, next) => {
  const { userId } = req.body;
  const currentUserId = req.user._id;

  if (!userId) {
    return next(new ErrorHandler("User ID is required", 400));
  }

  if (userId === currentUserId.toString()) {
    return next(new ErrorHandler("You cannot block yourself", 400));
  }

  const userToBlock = await User.findById(userId);
  if (!userToBlock) {
    return next(new ErrorHandler("User not found", 404));
  }

  const currentUser = await User.findById(currentUserId);

  if (!currentUser.blockedUsers.includes(userId)) {
    currentUser.blockedUsers.push(userId);
    await currentUser.save();
  }

  // Delete all chats between these users
  const chats = await Chat.find({
    participants: { $all: [currentUserId, userId] },
    isActive: true
  });

  for (const chat of chats) {
    chat.isActive = false;
    await chat.save();
    await Message.deleteMany({ chatId: chat._id });
  }

  res.status(200).json({
    success: true,
    message: "User blocked and chats deleted successfully"
  });
});

/**
 * Unblock a user
 * POST /api/report/unblock
 */
export const unblockUser = catchAsyncError(async (req, res, next) => {
  const { userId } = req.body;

  if (!userId) {
    return next(new ErrorHandler("User ID is required", 400));
  }

  const user = await User.findById(req.user._id);

  if (!user.blockedUsers.includes(userId)) {
    return next(new ErrorHandler("User is not blocked", 400));
  }

  user.blockedUsers = user.blockedUsers.filter(
    (id) => id.toString() !== userId
  );
  await user.save();

  res.status(200).json({
    success: true,
    message: "User unblocked successfully",
  });
});

/**
 * Get blocked users list
 * GET /api/report/blocked
 */
export const getBlockedUsers = catchAsyncError(async (req, res, next) => {
  const user = await User.findById(req.user._id).populate(
    'blockedUsers',
    '_id nickname gender'
  );

  res.status(200).json({
    success: true,
    blockedUsers: user.blockedUsers,
  });
});

/**
 * Get reports I have made (reports sent by me)
 * GET /api/report/my-reports
 */
export const getMyReports = catchAsyncError(async (req, res, next) => {
  const reports = await Report.find({ reporterId: req.user._id })
    .populate('reportedId', 'nickname gender')
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    reports,
  });
});

/**
 * Get reports about me (reports received about me)
 * GET /api/report/reports-about-me
 */
export const getReportsAboutMe = catchAsyncError(async (req, res, next) => {
  const reports = await Report.find({ reportedId: req.user._id })
    .populate('reporterId', 'nickname gender')
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    reports,
  });
});

// Admin endpoints (only for admin users)
/**
 * Get all reports (Admin only)
 * GET /api/report/admin/all
 */
export const getAllReports = catchAsyncError(async (req, res, next) => {
  // Check if user is admin (you can add an isAdmin flag to User model)
  const user = await User.findById(req.user._id);
  if (!user.isAdmin) {
    return next(new ErrorHandler("Admin access required", 403));
  }

  const reports = await Report.find({})
    .populate('reporterId', 'nickname gender')
    .populate('reportedId', 'nickname gender')
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    reports,
  });
});

/**
 * Update report status (Admin only)
 * PATCH /api/report/admin/:reportId
 */
export const updateReportStatus = catchAsyncError(async (req, res, next) => {
  const { reportId } = req.params;
  const { status, adminNote } = req.body;

  const user = await User.findById(req.user._id);
  if (!user.isAdmin) {
    return next(new ErrorHandler("Admin access required", 403));
  }

  const report = await Report.findById(reportId);
  if (!report) {
    return next(new ErrorHandler("Report not found", 404));
  }

  if (status) report.status = status;
  if (adminNote) report.adminNote = adminNote;
  await report.save();

  res.status(200).json({
    success: true,
    message: "Report updated successfully",
    report,
  });
});