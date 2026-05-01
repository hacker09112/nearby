// import express from "express";
// import { authenticateUser } from "../middleware/auth.js";
// import {
//   reportUser,
//   blockUser,
//   unblockUser,
//   getBlockedUsers,
// } from "../controllers/reportController.js";

// const router = express.Router();

// router.post("/", authenticateUser, reportUser);
// router.post("/block", authenticateUser, blockUser);
// router.post("/unblock", authenticateUser, unblockUser);
// router.get("/blocked", authenticateUser, getBlockedUsers);

// export default router;

// backend/src/routers/reportRoute.js
import express from "express";
import { authenticateUser } from "../middleware/auth.js";
import {
  reportUser,
  blockUser,
  unblockUser,
  getBlockedUsers,
  getMyReports,
  getReportsAboutMe,
  getAllReports,
  updateReportStatus,
} from "../controllers/reportController.js";

const router = express.Router();

// User routes
router.post("/", authenticateUser, reportUser);
router.post("/block", authenticateUser, blockUser);
router.post("/unblock", authenticateUser, unblockUser);
router.get("/blocked", authenticateUser, getBlockedUsers);
router.get("/my-reports", authenticateUser, getMyReports);
router.get("/about-me", authenticateUser, getReportsAboutMe);

// Admin routes (you can protect these properly)
router.get("/admin/all", authenticateUser, getAllReports);
router.patch("/admin/:reportId", authenticateUser, updateReportStatus);

export default router;