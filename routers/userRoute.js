// import { registerUser,verifyEmail,login, getUserProfile, logout, forgotPassword, verifyForgot, newPassword } from "../controllers/userController.js";
// import { setupProfile, getProfile, updateOnlineStatus } from "../controllers/userProfileController.js";
// import express from "express";
// import { authenticateUser } from "../middleware/auth.js";
// const router = express.Router();

// router.post("/register", registerUser);
// router.post("/verifyEmail", verifyEmail);
// router.post("/login", login);
// router.get("/me",authenticateUser, getUserProfile);
// router.get("/logout",authenticateUser, logout);
// router.post("/forgot", forgotPassword);
// router.post("/verifyForgot", verifyForgot);
// router.post("/newPassword", newPassword);

// // Anonymous profile routes
// router.post("/setup-profile", authenticateUser, setupProfile);
// router.get("/profile", authenticateUser, getProfile);
// router.patch("/online-status", authenticateUser, updateOnlineStatus);

// export default router;
// backend/src/routers/userRoute.js
import { registerUser, verifyEmail, login, getUserProfile, logout, forgotPassword, verifyForgot, newPassword } from "../controllers/userController.js";
import { 
  setupProfile, 
  getProfile, 
  updateOnlineStatus, 
  updateProfile, 
  uploadProfilePicture, 
  removeProfilePicture,
  getNicknameSuggestions,
  checkNicknameAvailability,
  getUserById 
} from "../controllers/userProfileController.js";
import express from "express";
import { authenticateUser } from "../middleware/auth.js";
import upload from "../middleware/upload.js";

const router = express.Router();
// Auth routes
router.post("/register", registerUser);
router.post("/verifyEmail", verifyEmail);
router.post("/login", login);
router.get("/me", authenticateUser, getUserProfile);
router.get("/logout", authenticateUser, logout);
router.post("/forgot", forgotPassword);
router.post("/verifyForgot", verifyForgot);
router.post("/newPassword", newPassword);

// Profile routes
router.post("/setup-profile", authenticateUser, setupProfile);
router.get("/profile", authenticateUser, getProfile);
router.patch("/online-status", authenticateUser, updateOnlineStatus);
router.put("/update-profile", authenticateUser, updateProfile);
router.post("/upload-profile-picture", authenticateUser, upload.single('image'), uploadProfilePicture);
router.delete("/remove-profile-picture", authenticateUser, removeProfilePicture);
router.get("/nickname-suggestions", authenticateUser, getNicknameSuggestions);
router.get("/check-nickname/:nickname", authenticateUser, checkNicknameAvailability);
router.get("/profile/:userId", authenticateUser, getUserById);

export default router;