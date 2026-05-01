// routes/chatRoutes.js - Add the new route
import express from "express";
import { authenticateUser } from "../middleware/auth.js";
import {
  createChat,
  getMyChats,
  getChatMessages,
  sendMessage,
  deleteChat,
  getUnreadCounts,
  deleteMessage, // ✅ Add this
} from "../controllers/chatController.js";

const router = express.Router();

router.post("/create", authenticateUser, createChat);
router.get("/my-chats", authenticateUser, getMyChats);
router.get("/:chatId/messages", authenticateUser, getChatMessages);
router.post("/:chatId/message", authenticateUser, sendMessage);
router.delete("/:chatId", authenticateUser, deleteChat);
router.get("/unread-counts", authenticateUser, getUnreadCounts);
router.delete("/:chatId/messages/:messageId", authenticateUser, deleteMessage); // ✅ Add this

export default router;