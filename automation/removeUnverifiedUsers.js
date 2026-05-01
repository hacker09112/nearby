import cron from "node-cron";
import User from "../models/userModel.js";

export const removeUnverifiedAccounts = () => {
  cron.schedule("0 0 * * *", async () => { // Daily at midnight
    try {
      const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const result = await User.deleteMany({
        verified: false,
        createdAt: { $lt: twentyFourHoursAgo },
      });
      if (result.deletedCount > 0) {
        console.log(`🧹 Removed ${result.deletedCount} unverified accounts`);
      }
    } catch (error) {
      console.error("Error removing unverified accounts:", error);
    }
  });
};