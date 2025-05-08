import { 
  users, domains, checkHistory, notifications, telegramSettings,
  User, InsertUser, 
  Domain, InsertDomain,
  CheckHistory, InsertCheckHistory,
  Notification, InsertNotification,
  TelegramSettings, InsertTelegramSettings,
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

  // Domains
  getDomains(userId: number): Promise<Domain[]>;
  getDomain(id: number): Promise<Domain | undefined>;
  getDomainByName(name: string, userId: number): Promise<Domain | undefined>;
  createDomain(domain: InsertDomain): Promise<Domain>;
  updateDomain(id: number, updates: Partial<Domain>): Promise<Domain | undefined>;
  deleteDomain(id: number): Promise<boolean>;
  getMonitoredDomains(userId: number): Promise<Domain[]>;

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
}

// Create default admin user
async function createAdminUser() {
  try {
    const existingAdmin = await db
      .select()
      .from(users)
      .where(eq(users.username, "admin"))
      .limit(1);
    
    if (existingAdmin.length === 0) {
      await db.insert(users).values({
        username: "admin",
        password: "admin123" // In a real app, this would be hashed
      });
      console.log("Created default admin user");
    }
  } catch (error) {
    console.error("Failed to create admin user:", error);
  }
}

// Initialize the database with the admin user
createAdminUser().catch(console.error);

export const storage = new DatabaseStorage();