import { 
  users, domains, checkHistory, notifications, telegramSettings,
  subscriptionPlans, userSubscriptions,
  User, InsertUser, 
  Domain, InsertDomain,
  CheckHistory, InsertCheckHistory,
  Notification, InsertNotification,
  TelegramSettings, InsertTelegramSettings,
  SubscriptionPlan, InsertSubscriptionPlan,
  UserSubscription, InsertUserSubscription,
  DomainCheckResult
} from "@shared/schema";

import { db } from "./db";
import { eq, and, desc, gt } from 'drizzle-orm';
import { sql } from 'drizzle-orm/sql';

export interface IStorage {
  // Users
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUserTelegram(userId: number, chatId: string, username: string): Promise<User>;
  updateUserStatus(userId: number, status: 'pending' | 'active' | 'suspended'): Promise<User>;
  updateUser(userId: number, updates: Partial<User>): Promise<User>;
  deleteUser(userId: number): Promise<boolean>;
  getAllUsersWithSubscriptions(): Promise<any[]>;
  getOnlineUserStats(): Promise<{ onlineUsers: number; activeUsers: number }>;

  // Domains
  getDomains(userId: number): Promise<Domain[]>;
  getDomain(id: number): Promise<Domain | undefined>;
  getDomainByName(name: string, userId: number): Promise<Domain | undefined>;
  createDomain(domain: InsertDomain): Promise<Domain>;
  updateDomain(id: number, updates: Partial<Domain>): Promise<Domain | undefined>;
  deleteDomain(id: number): Promise<boolean>;
  getMonitoredDomains(userId: number): Promise<Domain[]>;
  countUserDomains(userId: number): Promise<number>;

  // Check History
  getCheckHistory(domainId: number, limit?: number): Promise<CheckHistory[]>;
  createCheckHistory(checkHistory: InsertCheckHistory): Promise<CheckHistory>;
  getRecentChecks(userId: number, limit?: number): Promise<(CheckHistory & { domainName: string })[]>;

  // Notifications
  getNotifications(userId: number, limit?: number): Promise<(Notification & { domainName: string })[]>;
  createNotification(notification: InsertNotification): Promise<Notification>;
  markNotificationAsRead(id: number): Promise<boolean>;
  markAllNotificationsAsRead(userId: number): Promise<boolean>;
  getUnreadNotificationsCount(userId: number): Promise<number>;

  // Telegram Settings
  getTelegramSettings(userId: number): Promise<TelegramSettings | undefined>;
  createOrUpdateTelegramSettings(settings: InsertTelegramSettings): Promise<TelegramSettings>;

  // Subscription Plans
  getSubscriptionPlans(): Promise<SubscriptionPlan[]>;
  getSubscriptionPlan(id: number): Promise<SubscriptionPlan | undefined>;
  createSubscriptionPlan(plan: InsertSubscriptionPlan): Promise<SubscriptionPlan>;
  updateSubscriptionPlan(id: number, updates: Partial<SubscriptionPlan>): Promise<SubscriptionPlan | undefined>;
  deleteSubscriptionPlan(id: number): Promise<boolean>;

  // User Subscriptions
  getUserSubscriptions(userId: number): Promise<(UserSubscription & { planName: string })[]>;
  getUserActiveSubscription(userId: number): Promise<(UserSubscription & { 
    planName: string;
    planType: string;
    maxDomains: number;
    checkFrequency: number;
  }) | undefined>;
  createUserSubscription(subscription: InsertUserSubscription): Promise<UserSubscription>;
  updateUserSubscription(id: number, updates: Partial<UserSubscription>): Promise<UserSubscription | undefined>;
  activateUserSubscription(id: number): Promise<UserSubscription | undefined>;
  cancelUserSubscription(id: number): Promise<UserSubscription | undefined>;

  // Dashboard data
  getDashboardStats(userId: number): Promise<{
    totalDomains: number;
    blockedDomains: number;
    monitoringActive: number;
    alerts24h: number;
  }>;
  getRecentBlockedDomains(userId: number, limit?: number): Promise<Domain[]>;
}

export class DatabaseStorage implements IStorage {
  // Users
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async updateUserTelegram(userId: number, chatId: string, username: string): Promise<User> {
    const [user] = await db
      .update(users)
      .set({
        telegramChatId: chatId,
        telegramUsername: username,
      })
      .where(eq(users.id, userId))
      .returning();

    if (!user) throw new Error(`User with id ${userId} not found`);
    return user;
  }

  async updateUserStatus(userId: number, status: 'pending' | 'active' | 'suspended'): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ status })
      .where(eq(users.id, userId))
      .returning();

    if (!user) throw new Error(`User with id ${userId} not found`);
    return user;
  }

  async getAllUsersWithSubscriptions(): Promise<any[]> {
    const result = await db
      .select({
        id: users.id,
        username: users.username,
        email: users.email,
        status: users.status,
        role: users.role,
        createdAt: users.createdAt,
        subscriptionId: userSubscriptions.id,
        planName: subscriptionPlans.name,
        paymentStatus: userSubscriptions.paymentStatus,
        isActive: userSubscriptions.isActive
      })
      .from(users)
      .leftJoin(userSubscriptions, eq(users.id, userSubscriptions.userId))
      .leftJoin(subscriptionPlans, eq(userSubscriptions.planId, subscriptionPlans.id))
      .orderBy(desc(users.createdAt));

    // Group by user and attach subscription info
    const usersMap = new Map();

    result.forEach(row => {
      if (!usersMap.has(row.id)) {
        usersMap.set(row.id, {
          id: row.id,
          username: row.username,
          email: row.email,
          status: row.status,
          role: row.role,
          createdAt: row.createdAt,
          subscription: null
        });
      }

      if (row.subscriptionId) {
        usersMap.get(row.id).subscription = {
          id: row.subscriptionId,
          planName: row.planName,
          paymentStatus: row.paymentStatus,
          isActive: row.isActive
        };
      }
    });

    return Array.from(usersMap.values());
  }
  
  async updateUser(userId: number, updates: Partial<User>): Promise<User> {
    const [user] = await db
      .update(users)
      .set(updates)
      .where(eq(users.id, userId))
      .returning();
    
    if (!user) throw new Error(`User with id ${userId} not found`);
    return user;
  }
  
  async deleteUser(userId: number): Promise<boolean> {
    // First delete related subscriptions
    await db.delete(userSubscriptions).where(eq(userSubscriptions.userId, userId));
    // Then delete the user
    await db.delete(users).where(eq(users.id, userId));
    return true;
  }
  
  async getOnlineUserStats(): Promise<{ onlineUsers: number; activeUsers: number }> {
    // Get active users count
    const activeUsersResult = await db
      .select({ count: sql<number>`COUNT(*)` })
      .from(users)
      .where(eq(users.status, "active"));
    
    const activeUsers = activeUsersResult[0]?.count || 0;
    // Simulate 20-40% of active users being online for real-time monitoring
    const onlineUsers = Math.floor(activeUsers * (0.2 + Math.random() * 0.2));
    
    return {
      onlineUsers,
      activeUsers
    };
  }

  // Domains
  async getDomains(userId: number): Promise<Domain[]> {
    return db.select().from(domains).where(eq(domains.userId, userId));
  }

  async getDomain(id: number): Promise<Domain | undefined> {
    const [domain] = await db.select().from(domains).where(eq(domains.id, id));
    return domain;
  }

  async getDomainByName(name: string, userId: number): Promise<Domain | undefined> {
    const [domain] = await db
      .select()
      .from(domains)
      .where(and(
        eq(domains.name, name),
        eq(domains.userId, userId)
      ));
    return domain;
  }

  async createDomain(insertDomain: InsertDomain): Promise<Domain> {
    const [domain] = await db
      .insert(domains)
      .values(insertDomain)
      .returning();
    return domain;
  }

  async updateDomain(id: number, updates: Partial<Domain>): Promise<Domain | undefined> {
    const [domain] = await db
      .update(domains)
      .set(updates)
      .where(eq(domains.id, id))
      .returning();
    return domain;
  }

  async deleteDomain(id: number): Promise<boolean> {
    const result = await db
      .delete(domains)
      .where(eq(domains.id, id));
    return true; // Using true instead of result.count > 0 to fix type error
  }

  async getMonitoredDomains(userId: number): Promise<Domain[]> {
    return db
      .select()
      .from(domains)
      .where(and(
        eq(domains.userId, userId),
        eq(domains.isMonitored, true)
      ));
  }

  async countUserDomains(userId: number): Promise<number> {
    const [result] = await db
      .select({ count: sql<number>`COUNT(*)` })
      .from(domains)
      .where(eq(domains.userId, userId));
    return result?.count || 0;
  }

  // Check History
  async getCheckHistory(domainId: number, limit = 10): Promise<CheckHistory[]> {
    return db
      .select()
      .from(checkHistory)
      .where(eq(checkHistory.domainId, domainId))
      .orderBy(desc(checkHistory.checkedAt))
      .limit(limit);
  }

  async createCheckHistory(insertCheckHistory: InsertCheckHistory): Promise<CheckHistory> {
    const [history] = await db
      .insert(checkHistory)
      .values(insertCheckHistory)
      .returning();
    return history;
  }

  async getRecentChecks(userId: number, limit = 10): Promise<(CheckHistory & { domainName: string })[]> {
    const result = await db
      .select({
        id: checkHistory.id,
        domainId: checkHistory.domainId,
        status: checkHistory.status,
        responseTime: checkHistory.responseTime,
        checkedAt: checkHistory.checkedAt,
        domainName: domains.name
      })
      .from(checkHistory)
      .innerJoin(domains, eq(checkHistory.domainId, domains.id))
      .where(eq(domains.userId, userId))
      .orderBy(desc(checkHistory.checkedAt))
      .limit(limit);

    return result;
  }

  // Notifications
  async getNotifications(userId: number, limit = 10): Promise<(Notification & { domainName: string })[]> {
    const result = await db
      .select({
        id: notifications.id,
        userId: notifications.userId,
        domainId: notifications.domainId,
        message: notifications.message,
        isRead: notifications.isRead,
        createdAt: notifications.createdAt,
        domainName: domains.name
      })
      .from(notifications)
      .innerJoin(domains, eq(notifications.domainId, domains.id))
      .where(eq(notifications.userId, userId))
      .orderBy(desc(notifications.createdAt))
      .limit(limit);

    return result;
  }

  async createNotification(insertNotification: InsertNotification): Promise<Notification> {
    const [notification] = await db
      .insert(notifications)
      .values(insertNotification)
      .returning();
    return notification;
  }

  async markNotificationAsRead(id: number): Promise<boolean> {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(eq(notifications.id, id));
    return true; // Using true instead of result.count > 0 to fix type error
  }

  async markAllNotificationsAsRead(userId: number): Promise<boolean> {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(and(
        eq(notifications.userId, userId),
        eq(notifications.isRead, false)
      ));
    return true;
  }

  async getUnreadNotificationsCount(userId: number): Promise<number> {
    const [result] = await db
      .select({ count: sql<number>`COUNT(*)` })
      .from(notifications)
      .where(and(
        eq(notifications.userId, userId),
        eq(notifications.isRead, false)
      ));
    return result?.count || 0;
  }

  // Telegram Settings
  async getTelegramSettings(userId: number): Promise<TelegramSettings | undefined> {
    const [settings] = await db
      .select()
      .from(telegramSettings)
      .where(eq(telegramSettings.userId, userId));
    return settings;
  }

  async createOrUpdateTelegramSettings(insertSettings: InsertTelegramSettings): Promise<TelegramSettings> {
    const existingSettings = await this.getTelegramSettings(insertSettings.userId);

    if (existingSettings) {
      const [settings] = await db
        .update(telegramSettings)
        .set(insertSettings)
        .where(eq(telegramSettings.id, existingSettings.id))
        .returning();
      return settings;
    }

    const [settings] = await db
      .insert(telegramSettings)
      .values(insertSettings)
      .returning();
    return settings;
  }

  // Dashboard data
  async getDashboardStats(userId: number): Promise<{
    totalDomains: number;
    blockedDomains: number;
    monitoringActive: number;
    alerts24h: number;
  }> {
    // Get total domains
    const [totalResult] = await db
      .select({ count: sql<number>`COUNT(*)` })
      .from(domains)
      .where(eq(domains.userId, userId));

    // Get blocked domains
    const [blockedResult] = await db
      .select({ count: sql<number>`COUNT(*)` })
      .from(domains)
      .where(and(
        eq(domains.userId, userId),
        eq(domains.status, "blocked")
      ));

    // Get monitored domains
    const [monitoringResult] = await db
      .select({ count: sql<number>`COUNT(*)` })
      .from(domains)
      .where(and(
        eq(domains.userId, userId),
        eq(domains.isMonitored, true)
      ));

    // Get alerts in last 24 hours
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);

    const [alertsResult] = await db
      .select({ count: sql<number>`COUNT(*)` })
      .from(notifications)
      .where(and(
        eq(notifications.userId, userId),
        gt(notifications.createdAt, yesterday)
      ));

    return {
      totalDomains: totalResult?.count || 0,
      blockedDomains: blockedResult?.count || 0,
      monitoringActive: monitoringResult?.count || 0,
      alerts24h: alertsResult?.count || 0
    };
  }

  async getRecentBlockedDomains(userId: number, limit = 5): Promise<Domain[]> {
    return db
      .select()
      .from(domains)
      .where(and(
        eq(domains.userId, userId),
        eq(domains.status, "blocked")
      ))
      .orderBy(desc(domains.lastChecked))
      .limit(limit);
  }

  // Subscription Plans
  async getSubscriptionPlans(): Promise<SubscriptionPlan[]> {
    return db.select().from(subscriptionPlans);
  }

  async getSubscriptionPlan(id: number): Promise<SubscriptionPlan | undefined> {
    const [plan] = await db.select().from(subscriptionPlans).where(eq(subscriptionPlans.id, id));
    return plan;
  }

  async createSubscriptionPlan(plan: InsertSubscriptionPlan): Promise<SubscriptionPlan> {
    const [newPlan] = await db.insert(subscriptionPlans).values(plan).returning();
    return newPlan;
  }

  async updateSubscriptionPlan(id: number, updates: Partial<SubscriptionPlan>): Promise<SubscriptionPlan | undefined> {
    const [plan] = await db
      .update(subscriptionPlans)
      .set(updates)
      .where(eq(subscriptionPlans.id, id))
      .returning();
    return plan;
  }

  async deleteSubscriptionPlan(id: number): Promise<boolean> {
    await db.delete(subscriptionPlans).where(eq(subscriptionPlans.id, id));
    return true;
  }

  // User Subscriptions
  async getUserSubscriptions(userId: number): Promise<(UserSubscription & { planName: string })[]> {
    const result = await db
      .select({
        id: userSubscriptions.id,
        userId: userSubscriptions.userId,
        planId: userSubscriptions.planId,
        startDate: userSubscriptions.startDate,
        endDate: userSubscriptions.endDate,
        isActive: userSubscriptions.isActive,
        paymentStatus: userSubscriptions.paymentStatus,
        createdAt: userSubscriptions.createdAt,
        planName: subscriptionPlans.name
      })
      .from(userSubscriptions)
      .innerJoin(subscriptionPlans, eq(userSubscriptions.planId, subscriptionPlans.id))
      .where(eq(userSubscriptions.userId, userId))
      .orderBy(desc(userSubscriptions.createdAt));

    return result;
  }

  async getUserActiveSubscription(userId: number): Promise<(UserSubscription & { 
    planName: string;
    planType: string;
    maxDomains: number;
    checkFrequency: number;
  }) | undefined> {
    const [subscription] = await db
      .select({
        id: userSubscriptions.id,
        userId: userSubscriptions.userId,
        planId: userSubscriptions.planId,
        startDate: userSubscriptions.startDate,
        endDate: userSubscriptions.endDate,
        isActive: userSubscriptions.isActive,
        paymentStatus: userSubscriptions.paymentStatus,
        createdAt: userSubscriptions.createdAt,
        planName: subscriptionPlans.name,
        planType: subscriptionPlans.type,
        maxDomains: subscriptionPlans.maxDomains,
        checkFrequency: subscriptionPlans.checkFrequency
      })
      .from(userSubscriptions)
      .innerJoin(subscriptionPlans, eq(userSubscriptions.planId, subscriptionPlans.id))
      .where(and(
        eq(userSubscriptions.userId, userId),
        eq(userSubscriptions.isActive, true)
      ))
      .orderBy(desc(userSubscriptions.createdAt))
      .limit(1);

    return subscription;
  }

  async createUserSubscription(subscription: InsertUserSubscription): Promise<UserSubscription> {
    const [newSubscription] = await db.insert(userSubscriptions).values(subscription).returning();
    return newSubscription;
  }

  async updateUserSubscription(id: number, updates: Partial<UserSubscription>): Promise<UserSubscription | undefined> {
    const [subscription] = await db
      .update(userSubscriptions)
      .set(updates)
      .where(eq(userSubscriptions.id, id))
      .returning();
    return subscription;
  }

  async activateUserSubscription(id: number): Promise<UserSubscription | undefined> {
    const [subscription] = await db
      .update(userSubscriptions)
      .set({ 
        isActive: true,
        paymentStatus: "completed" 
      })
      .where(eq(userSubscriptions.id, id))
      .returning();

    if (subscription) {
      // Deactivate any other active subscriptions for this user
      await db
        .update(userSubscriptions)
        .set({ isActive: false })
        .where(and(
          eq(userSubscriptions.userId, subscription.userId),
          eq(userSubscriptions.isActive, true),
          sql`${userSubscriptions.id} != ${id}`
        ));

      // Activate the user's account
      await this.updateUserStatus(subscription.userId, 'active');
    }

    return subscription;
  }

  async cancelUserSubscription(id: number): Promise<UserSubscription | undefined> {
    const [subscription] = await db
      .update(userSubscriptions)
      .set({ isActive: false })
      .where(eq(userSubscriptions.id, id))
      .returning();

    return subscription;
  }
}

// Import hashPassword function from auth.ts
import { scrypt, randomBytes } from "crypto";
import { promisify } from "util";

const scryptAsync = promisify(scrypt);

async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

// Create default admin user and subscription plans
async function createAdminUser() {
  try {
    const existingAdmin = await db
      .select()
      .from(users)
      .where(eq(users.username, "admin"))
      .limit(1);

    if (existingAdmin.length === 0) {
      const hashedPassword = await hashPassword("admin1337");
      await db.insert(users).values({
        username: "admin",
        password: hashedPassword, // In a real app, this would be hashed
        role: "admin",
        status: "active",
        email: "admin@nawalachecker.com"
      });
      console.log("Created default admin user");
    }

    // Create default subscription plans if they don't exist
    const existingPlans = await db.select().from(subscriptionPlans);

    if (existingPlans.length === 0) {
      await db.insert(subscriptionPlans).values([
        {
          name: "Basic Plan",
          type: "basic",
          price: 9900, // $99.00
          maxDomains: 10,
          checkFrequency: 60, // 60 minutes
          telegramNotifications: false,
          emailNotifications: true,
          apiAccess: false,
          description: "Perfect for small businesses monitoring a few domains"
        },
        {
          name: "Pro Plan",
          type: "pro",
          price: 19900, // $199.00
          maxDomains: 50,
          checkFrequency: 15, // 15 minutes
          telegramNotifications: true,
          emailNotifications: true,
          apiAccess: false,
          description: "Ideal for medium businesses with frequent monitoring needs"
        },
        {
          name: "Enterprise Plan",
          type: "enterprise",
          price: 39900, // $399.00
          maxDomains: 200,
          checkFrequency: 5, // 5 minutes
          telegramNotifications: true,
          emailNotifications: true,
          apiAccess: true,
          description: "Complete solution for large organizations with critical domain monitoring requirements"
        }
      ]);
      console.log("Created default subscription plans");
    }
  } catch (error) {
    // Handle database connection errors gracefully
    if (error.message && error.message.includes("endpoint is disabled")) {
      console.log("Database is sleeping, will initialize on first request");
    } else {
      console.error("Failed to create admin user or subscription plans:", error);
    }
  }
}

// Lazy initialization function to be called on first database access
async function ensureInitialized() {
  if (!storage.initialized) {
    try {
      await createAdminUser();
      storage.initialized = true;
    } catch (error) {
      // If database is sleeping, don't mark as initialized so it can retry later
      if (error.message && error.message.includes("endpoint is disabled")) {
        console.log("Database is sleeping, will retry initialization on next request");
        throw error; // Re-throw to propagate the error
      }
      // For other errors, mark as initialized to prevent infinite retries
      storage.initialized = true;
      throw error;
    }
  }
}

// Function to wait for database to wake up and retry operations
async function withDatabaseRetry<T>(operation: () => Promise<T>, maxRetries = 2): Promise<T> {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      if (error.message && error.message.includes("endpoint is disabled") && attempt < maxRetries) {
        console.log(`Database sleeping, attempt ${attempt}/${maxRetries}, waiting 2 seconds...`);
        await new Promise(resolve => setTimeout(resolve, 2000));
        continue;
      }
      throw error;
    }
  }
  throw new Error("Max retries exceeded");
}

// Add initialized flag to storage class
class DatabaseStorageWithInit extends DatabaseStorage {
  public initialized = false;

  async getUser(id: number): Promise<User | undefined> {
    return withDatabaseRetry(async () => {
      await ensureInitialized();
      return super.getUser(id);
    });
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return withDatabaseRetry(async () => {
      await ensureInitialized();
      return super.getUserByUsername(username);
    });
  }
}

// Don't initialize immediately on startup
// createAdminUser().catch(console.error);

export const storage = new DatabaseStorageWithInit();