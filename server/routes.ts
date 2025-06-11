import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { z } from "zod";
import { 
  insertDomainSchema, 
  insertCheckHistorySchema, 
  insertNotificationSchema, 
  insertTelegramSettingsSchema,
  domainCheckResultSchema
} from "@shared/schema";
import axios from "axios";
import { setupAuth } from "./auth";
import { scrypt, randomBytes } from "crypto";
import { promisify } from "util";
import { telegramBot } from "./telegram";

const scryptAsync = promisify(scrypt);

async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

// Real Nawala checker function using the provided API
async function checkDomain(domain: string): Promise<{
  status: "blocked" | "accessible" | "error";
  responseTime: number;
}> {
  try {
    const startTime = Date.now();
    
    // Make a request to the Nawala API
    const response = await axios.get(`https://check.skiddle.id/?domain=${domain}`);
    const responseTime = Date.now() - startTime;
    
    // Check if the response contains the domain and blocked status
    if (response.data && response.data[domain] && typeof response.data[domain].blocked === 'boolean') {
      const blocked = response.data[domain].blocked;
      return {
        status: blocked ? "blocked" : "accessible",
        responseTime
      };
    } else {
      // API returned unexpected format
      return {
        status: "error",
        responseTime,
      };
    }
  } catch (error) {
    console.error(`Error checking domain ${domain}:`, error);
    return {
      status: "error",
      responseTime: 0
    };
  }
}

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);
  
  // Set up authentication
  setupAuth(app);
  
  // Allow public access to check API without authentication
  app.post("/api/check/public", async (req, res) => {
    try {
      const { domains } = req.body;
      
      if (!domains || !Array.isArray(domains) || domains.length === 0) {
        return res.status(400).json({ message: "No domains provided" });
      }
      
      if (domains.length > 10) {
        return res.status(400).json({ message: "Maximum 10 domains allowed per check" });
      }
      
      const results = [];
      
      for (const domainName of domains) {
        // Check if the domain is valid
        if (typeof domainName !== 'string' || !domainName.trim()) {
          results.push({
            name: domainName,
            status: "error",
            message: "Invalid domain name"
          });
          continue;
        }
        
        const normalizedDomain = domainName.toLowerCase().trim();
        
        // Check the domain against Nawala
        const checkResult = await checkDomain(normalizedDomain);
        
        results.push({
          name: normalizedDomain,
          status: checkResult.status,
          responseTime: checkResult.responseTime,
          checkedAt: new Date()
        });
      }
      
      res.json(results);
    } catch (error) {
      res.status(500).json({ message: "Error checking domains" });
    }
  });
  
  // Authentication middleware for protected routes
  const authenticateUser = (req: Request, res: Response, next: Function) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Not authenticated" });
    }
    
    req.body.userId = req.user.id;
    next();
  };
  
  // API routes - protect all routes except for auth and public endpoints
  app.use("/api/dashboard", authenticateUser);
  app.use("/api/domains", authenticateUser);
  app.use("/api/history", authenticateUser);
  app.use("/api/notifications", authenticateUser);
  app.use("/api/telegram", authenticateUser);
  app.use("/api/check", authenticateUser);
  
  // Admin routes - protect with admin role check
  const requireAdmin = (req: Request, res: Response, next: Function) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Not authenticated" });
    }
    if (req.user.role !== "admin") {
      return res.status(403).json({ message: "Admin access required" });
    }
    next();
  };

  app.use("/api/admin", authenticateUser, requireAdmin);
  
  // Subscription routes - protect admin routes
  app.use("/api/subscription-plans/admin", authenticateUser);
  
  // Public endpoints for subscription plans
  app.get("/api/subscription-plans", async (req, res) => {
    try {
      const plans = await storage.getSubscriptionPlans();
      res.json(plans);
    } catch (error) {
      console.error("Error fetching subscription plans:", error);
      res.status(500).json({ message: "Error fetching subscription plans" });
    }
  });
  
  // Admin endpoints for user management
  app.get("/api/admin/users", async (req, res) => {
    try {
      const users = await storage.getAllUsersWithSubscriptions();
      res.json(users);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: "Error fetching users" });
    }
  });
  
  app.post("/api/admin/users/:userId/activate", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const user = await storage.updateUserStatus(userId, "active");
      
      // Also activate their subscription
      const subscription = await storage.getUserActiveSubscription(userId);
      if (subscription) {
        await storage.activateUserSubscription(subscription.id);
      }
      
      res.json({ message: "User activated successfully", user });
    } catch (error) {
      console.error("Error activating user:", error);
      res.status(500).json({ message: "Error activating user" });
    }
  });
  
  app.post("/api/admin/users/:userId/suspend", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const user = await storage.updateUserStatus(userId, "suspended");
      res.json({ message: "User suspended successfully", user });
    } catch (error) {
      console.error("Error suspending user:", error);
      res.status(500).json({ message: "Error suspending user" });
    }
  });
  
  // Create new user (admin only)
  app.post("/api/admin/users", async (req, res) => {
    try {
      const { username, email, password, role, status } = req.body;
      
      if (!username || !password) {
        return res.status(400).json({ message: "Username and password are required" });
      }
      
      // Check if username already exists
      const existingUser = await storage.getUserByUsername(username);
      if (existingUser) {
        return res.status(400).json({ message: "Username already exists" });
      }
      
      // Hash password and create user
      const hashedPassword = await hashPassword(password);
      const user = await storage.createUser({
        username,
        password: hashedPassword,
        email: email || null,
        role: role || "user",
        status: status || "active"
      });
      
      res.json({ message: "User created successfully", user });
    } catch (error) {
      console.error("Error creating user:", error);
      res.status(500).json({ message: "Error creating user" });
    }
  });
  
  // Update user (admin only)
  app.put("/api/admin/users/:userId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const { username, email, role, status } = req.body;
      
      const user = await storage.updateUser(userId, {
        username,
        email,
        role,
        status
      });
      
      res.json({ message: "User updated successfully", user });
    } catch (error) {
      console.error("Error updating user:", error);
      res.status(500).json({ message: "Error updating user" });
    }
  });
  
  // Delete user (admin only)
  app.delete("/api/admin/users/:userId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      await storage.deleteUser(userId);
      res.json({ message: "User deleted successfully" });
    } catch (error) {
      console.error("Error deleting user:", error);
      res.status(500).json({ message: "Error deleting user" });
    }
  });
  
  // Change user status (admin only)
  app.post("/api/admin/users/:userId/status", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const { status } = req.body;
      
      const user = await storage.updateUserStatus(userId, status);
      res.json({ message: "User status updated successfully", user });
    } catch (error) {
      console.error("Error updating user status:", error);
      res.status(500).json({ message: "Error updating user status" });
    }
  });
  
  // Get online stats (admin only)
  app.get("/api/admin/online-stats", async (req, res) => {
    try {
      const stats = await storage.getOnlineUserStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching online stats:", error);
      res.status(500).json({ message: "Error fetching online stats" });
    }
  });
  
  // Dashboard stats
  app.get("/api/dashboard/stats", async (req, res) => {
    try {
      const userId = req.body.userId;
      const stats = await storage.getDashboardStats(userId);
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Error fetching dashboard stats" });
    }
  });
  
  // Get recent blocked domains
  app.get("/api/dashboard/recent-blocked", async (req, res) => {
    try {
      const userId = req.body.userId;
      const domains = await storage.getRecentBlockedDomains(userId);
      res.json(domains);
    } catch (error) {
      res.status(500).json({ message: "Error fetching recent blocked domains" });
    }
  });
  
  // Get all domains
  app.get("/api/domains", async (req, res) => {
    try {
      const userId = req.body.userId;
      const domains = await storage.getDomains(userId);
      res.json(domains);
    } catch (error) {
      res.status(500).json({ message: "Error fetching domains" });
    }
  });
  
  // Get a single domain
  app.get("/api/domains/:id", async (req, res) => {
    try {
      const domainId = parseInt(req.params.id);
      const domain = await storage.getDomain(domainId);
      
      if (!domain) {
        return res.status(404).json({ message: "Domain not found" });
      }
      
      // Check if the domain belongs to the user
      if (domain.userId !== req.body.userId) {
        return res.status(403).json({ message: "Not authorized to access this domain" });
      }
      
      res.json(domain);
    } catch (error) {
      res.status(500).json({ message: "Error fetching domain" });
    }
  });
  
  // Create a domain
  app.post("/api/domains", async (req, res) => {
    try {
      const parsedBody = insertDomainSchema.parse({
        ...req.body,
        name: req.body.name.toLowerCase().trim()
      });
      
      // Check if domain already exists for this user
      const existingDomain = await storage.getDomainByName(parsedBody.name, parsedBody.userId);
      if (existingDomain) {
        return res.status(400).json({ message: "Domain already exists" });
      }
      
      const domain = await storage.createDomain(parsedBody);
      res.status(201).json(domain);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid domain data", errors: error.errors });
      }
      res.status(500).json({ message: "Error creating domain" });
    }
  });
  
  // Update a domain
  app.patch("/api/domains/:id", async (req, res) => {
    try {
      const domainId = parseInt(req.params.id);
      const domain = await storage.getDomain(domainId);
      
      if (!domain) {
        return res.status(404).json({ message: "Domain not found" });
      }
      
      // Check if the domain belongs to the user
      if (domain.userId !== req.body.userId) {
        return res.status(403).json({ message: "Not authorized to update this domain" });
      }
      
      const updatedDomain = await storage.updateDomain(domainId, req.body);
      res.json(updatedDomain);
    } catch (error) {
      res.status(500).json({ message: "Error updating domain" });
    }
  });
  
  // Delete a domain
  app.delete("/api/domains/:id", async (req, res) => {
    try {
      const domainId = parseInt(req.params.id);
      const domain = await storage.getDomain(domainId);
      
      if (!domain) {
        return res.status(404).json({ message: "Domain not found" });
      }
      
      // Check if the domain belongs to the user
      if (domain.userId !== req.body.userId) {
        return res.status(403).json({ message: "Not authorized to delete this domain" });
      }
      
      await storage.deleteDomain(domainId);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Error deleting domain" });
    }
  });
  
  // Check a domain
  app.post("/api/check", async (req, res) => {
    try {
      const { domains } = req.body;
      const userId = req.body.userId;
      
      if (!domains || !Array.isArray(domains) || domains.length === 0) {
        return res.status(400).json({ message: "No domains provided" });
      }
      
      if (domains.length > 10) {
        return res.status(400).json({ message: "Maximum 10 domains allowed per check" });
      }
      
      const results = [];
      
      for (const domainName of domains) {
        // Check if the domain is valid
        if (typeof domainName !== 'string' || !domainName.trim()) {
          results.push({
            name: domainName,
            status: "error",
            message: "Invalid domain name"
          });
          continue;
        }
        
        const normalizedDomain = domainName.toLowerCase().trim();
        
        // Check the domain against Nawala
        const checkResult = await checkDomain(normalizedDomain);
        
        // Find or create the domain in our database
        let domain = await storage.getDomainByName(normalizedDomain, userId);
        
        if (!domain) {
          domain = await storage.createDomain({
            name: normalizedDomain,
            userId,
            isMonitored: false
          });
        }
        
        // Update the domain status
        await storage.updateDomain(domain.id, {
          status: checkResult.status,
          lastChecked: new Date(),
          responseTime: checkResult.responseTime
        });
        
        // Create check history
        await storage.createCheckHistory({
          domainId: domain.id,
          status: checkResult.status,
          responseTime: checkResult.responseTime
        });
        
        // If the domain was blocked and it wasn't before, create a notification
        if (checkResult.status === "blocked" && domain.status !== "blocked") {
          await storage.createNotification({
            userId,
            domainId: domain.id,
            message: `Domain ${normalizedDomain} is now blocked by Nawala`
          });

          // Get user's Telegram settings and user info
          const telegramSettings = await storage.getTelegramSettings(userId);
          if (telegramSettings && telegramSettings.notifyBlocked) {
            // Get user's Telegram chat ID if connected
            const user = await storage.getUserById(userId);
            const userChatId = user?.telegramChatId || undefined;
            
            // Send Telegram notification
            await telegramBot.sendBlockedDomainAlert(normalizedDomain, checkResult.responseTime, userChatId);
          }
        }

        // If the domain was unblocked (was blocked before, now accessible)
        if (checkResult.status === "accessible" && domain.status === "blocked") {
          await storage.createNotification({
            userId,
            domainId: domain.id,
            message: `Domain ${normalizedDomain} is now accessible`
          });

          // Get user's Telegram settings and user info
          const telegramSettings = await storage.getTelegramSettings(userId);
          if (telegramSettings && telegramSettings.notifyUnblocked) {
            // Get user's Telegram chat ID if connected
            const user = await storage.getUserById(userId);
            const userChatId = user?.telegramChatId || undefined;
            
            // Send Telegram notification
            await telegramBot.sendUnblockedDomainAlert(normalizedDomain, checkResult.responseTime, userChatId);
          }
        }
        
        results.push({
          name: normalizedDomain,
          status: checkResult.status,
          responseTime: checkResult.responseTime,
          checkedAt: new Date()
        });
      }
      
      res.json(results);
    } catch (error) {
      res.status(500).json({ message: "Error checking domains" });
    }
  });
  
  // Get check history for a domain
  app.get("/api/domains/:id/history", async (req, res) => {
    try {
      const domainId = parseInt(req.params.id);
      const domain = await storage.getDomain(domainId);
      
      if (!domain) {
        return res.status(404).json({ message: "Domain not found" });
      }
      
      // Check if the domain belongs to the user
      if (domain.userId !== req.body.userId) {
        return res.status(403).json({ message: "Not authorized to access this domain's history" });
      }
      
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 10;
      const history = await storage.getCheckHistory(domainId, limit);
      
      res.json(history);
    } catch (error) {
      res.status(500).json({ message: "Error fetching check history" });
    }
  });
  
  // Get recent checks
  app.get("/api/history/recent", async (req, res) => {
    try {
      const userId = req.body.userId;
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 10;
      const checks = await storage.getRecentChecks(userId, limit);
      
      res.json(checks);
    } catch (error) {
      res.status(500).json({ message: "Error fetching recent checks" });
    }
  });
  
  // Get notifications
  app.get("/api/notifications", async (req, res) => {
    try {
      const userId = req.body.userId;
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 10;
      const notifications = await storage.getNotifications(userId, limit);
      
      res.json(notifications);
    } catch (error) {
      res.status(500).json({ message: "Error fetching notifications" });
    }
  });
  
  // Mark notification as read
  app.patch("/api/notifications/:id/read", async (req, res) => {
    try {
      const notificationId = parseInt(req.params.id);
      const success = await storage.markNotificationAsRead(notificationId);
      
      if (!success) {
        return res.status(404).json({ message: "Notification not found" });
      }
      
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Error marking notification as read" });
    }
  });
  
  // Mark all notifications as read
  app.patch("/api/notifications/read-all", async (req, res) => {
    try {
      const userId = req.body.userId;
      const success = await storage.markAllNotificationsAsRead(userId);
      
      res.status(success ? 204 : 500).send();
    } catch (error) {
      res.status(500).json({ message: "Error marking notifications as read" });
    }
  });
  
  // Get unread notifications count
  app.get("/api/notifications/unread-count", async (req, res) => {
    try {
      const userId = req.body.userId;
      const count = await storage.getUnreadNotificationsCount(userId);
      
      res.json({ count });
    } catch (error) {
      res.status(500).json({ message: "Error fetching unread notifications count" });
    }
  });
  
  // Get Telegram settings
  app.get("/api/telegram/settings", async (req, res) => {
    try {
      const userId = req.body.userId;
      const settings = await storage.getTelegramSettings(userId);
      
      if (!settings) {
        // Return default settings if none exist
        return res.json({
          userId,
          notifyBlocked: true,
          notifyUnblocked: true,
          dailySummary: true
        });
      }
      
      res.json(settings);
    } catch (error) {
      res.status(500).json({ message: "Error fetching Telegram settings" });
    }
  });
  
  // Update Telegram settings
  app.post("/api/telegram/settings", async (req, res) => {
    try {
      const userId = req.body.userId;
      const parsedBody = insertTelegramSettingsSchema.parse({
        ...req.body,
        userId
      });
      
      const settings = await storage.createOrUpdateTelegramSettings(parsedBody);
      res.json(settings);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid settings data", errors: error.errors });
      }
      res.status(500).json({ message: "Error updating Telegram settings" });
    }
  });
  
  // Connect Telegram
  app.post("/api/telegram/connect", async (req, res) => {
    try {
      const userId = req.body.userId;
      const { chatId, username } = req.body;
      
      if (!chatId || !username) {
        return res.status(400).json({ message: "Chat ID and username are required" });
      }
      
      const user = await storage.updateUserTelegram(userId, chatId, username);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ message: "Error connecting Telegram account" });
    }
  });

  // Test Telegram notification
  app.post("/api/telegram/test", async (req, res) => {
    try {
      const success = await telegramBot.sendMessage("🧪 Test notification from @trusploit_bot\n\nTelegram integration is working correctly!");
      
      if (success) {
        res.json({ success: true, message: "Test notification sent successfully" });
      } else {
        res.status(500).json({ success: false, message: "Failed to send test notification" });
      }
    } catch (error) {
      res.status(500).json({ success: false, message: "Error sending test notification" });
    }
  });

  // Auto monitoring alert notification
  app.post("/api/telegram/auto-monitoring-alert", async (req, res) => {
    try {
      const { blockedDomains } = req.body;
      
      console.log("Received auto monitoring alert request:", { blockedDomains });
      
      if (!blockedDomains || !Array.isArray(blockedDomains) || blockedDomains.length === 0) {
        return res.status(400).json({ message: "No blocked domains provided" });
      }

      let successCount = 0;
      let failureCount = 0;

      // Send alert for each blocked domain
      for (const domain of blockedDomains) {
        try {
          console.log(`Sending Telegram alert for domain: ${domain.name}`);
          const success = await telegramBot.sendAutoMonitoringAlert(domain.name, domain.responseTime || 0);
          if (success) {
            successCount++;
            console.log(`Successfully sent alert for ${domain.name}`);
          } else {
            failureCount++;
            console.log(`Failed to send alert for ${domain.name}`);
          }
        } catch (domainError) {
          failureCount++;
          console.error(`Error sending alert for domain ${domain.name}:`, domainError);
        }
      }
      
      console.log(`Auto monitoring alerts completed: ${successCount} success, ${failureCount} failures`);
      
      res.json({ 
        success: successCount > 0, 
        message: `Auto monitoring alerts: ${successCount} sent successfully, ${failureCount} failed`,
        successCount,
        failureCount
      });
    } catch (error) {
      console.error("Error sending auto monitoring alert:", error);
      res.status(500).json({ success: false, message: "Error sending auto monitoring alert" });
    }
  });
  
  return httpServer;
}
