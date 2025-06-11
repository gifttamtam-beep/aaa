
import { telegramBot } from "./telegram";
import { storage } from "./storage";
import { CronJob } from "cron";

// Function to send daily summary
async function sendDailySummary() {
  try {
    console.log("Sending daily summary report...");
    
    // Get daily statistics (you might need to implement this in storage)
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    // For now, we'll use mock data. You can implement proper stats collection
    const stats = {
      totalChecks: 0,
      blockedCount: 0,
      accessibleCount: 0,
      errorCount: 0
    };
    
    await telegramBot.sendDailySummary(stats);
    console.log("Daily summary sent successfully");
  } catch (error) {
    console.error("Error sending daily summary:", error);
  }
}

// Schedule daily summary at 9:00 AM Jakarta time (UTC+7)
export const dailySummaryJob = new CronJob(
  '0 9 * * *', // 9:00 AM every day
  sendDailySummary,
  null,
  false, // Don't start automatically
  'Asia/Jakarta'
);

// Function to start the scheduler
export function startScheduler() {
  console.log("Starting Telegram notification scheduler...");
  dailySummaryJob.start();
}

// Function to stop the scheduler
export function stopScheduler() {
  console.log("Stopping Telegram notification scheduler...");
  dailySummaryJob.stop();
}
