import cron from "node-cron";
import Chat from "../models/chatModel.js";
import Message from "../models/messageModel.js";

/**
 * Cron job to clean up expired chats and messages
 * Runs every 5 minutes
 */
export const removeExpiredChats = () => {
  cron.schedule("*/5 * * * *", async () => {
    try {
      const now = new Date();

      // Find all expired active chats
      const expiredChats = await Chat.find({
        isActive: true,
        expiresAt: { $lt: now },
      });

      if (expiredChats.length > 0) {
        const chatIds = expiredChats.map((chat) => chat._id);

        // Mark chats as inactive
        await Chat.updateMany(
          { _id: { $in: chatIds } },
          { isActive: false }
        );

        // Delete messages for expired chats immediately
        await Message.deleteMany({ chatId: { $in: chatIds } });

        console.log(`🧹 Cleaned up ${expiredChats.length} expired chats and their messages`);
      }
    } catch (error) {
      console.error("Error removing expired chats:", error);
    }
  });
};