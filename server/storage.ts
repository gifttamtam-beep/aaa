import { 
  User, InsertUser, 
  Domain, InsertDomain,
  CheckHistory, InsertCheckHistory,
  Notification, InsertNotification,
  TelegramSettings, InsertTelegramSettings,
  DomainCheckResult
} from "@shared/schema";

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

export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private domains: Map<number, Domain>;
  private checkHistory: Map<number, CheckHistory>;
  private notifications: Map<number, Notification>;
  private telegramSettings: Map<number, TelegramSettings>;
  private currentIds: {
    users: number;
    domains: number;
    checkHistory: number;
    notifications: number;
    telegramSettings: number;
  };

  constructor() {
    this.users = new Map();
    this.domains = new Map();
    this.checkHistory = new Map();
    this.notifications = new Map();
    this.telegramSettings = new Map();

    this.currentIds = {
      users: 1,
      domains: 1,
      checkHistory: 1,
      notifications: 1,
      telegramSettings: 1,
    };

    // Create a default user for testing
    this.createUser({
      username: "admin",
      password: "admin123",
      telegramChatId: null,
      telegramUsername: null,
    });
  }

  // Users
  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.currentIds.users++;
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async updateUserTelegram(userId: number, chatId: string, username: string): Promise<User> {
    const user = await this.getUser(userId);
    if (!user) throw new Error(`User with id ${userId} not found`);
    
    const updatedUser: User = {
      ...user,
      telegramChatId: chatId,
      telegramUsername: username,
    };
    
    this.users.set(userId, updatedUser);
    return updatedUser;
  }

  // Domains
  async getDomains(userId: number): Promise<Domain[]> {
    return Array.from(this.domains.values()).filter(
      (domain) => domain.userId === userId
    );
  }

  async getDomain(id: number): Promise<Domain | undefined> {
    return this.domains.get(id);
  }

  async getDomainByName(name: string, userId: number): Promise<Domain | undefined> {
    return Array.from(this.domains.values()).find(
      (domain) => domain.name === name && domain.userId === userId
    );
  }

  async createDomain(insertDomain: InsertDomain): Promise<Domain> {
    const id = this.currentIds.domains++;
    const now = new Date();
    const domain: Domain = { 
      ...insertDomain, 
      id, 
      lastChecked: null,
      status: "unknown",
      responseTime: null,
      createdAt: now
    };
    
    this.domains.set(id, domain);
    return domain;
  }

  async updateDomain(id: number, updates: Partial<Domain>): Promise<Domain | undefined> {
    const domain = await this.getDomain(id);
    if (!domain) return undefined;

    const updatedDomain: Domain = { ...domain, ...updates };
    this.domains.set(id, updatedDomain);
    return updatedDomain;
  }

  async deleteDomain(id: number): Promise<boolean> {
    return this.domains.delete(id);
  }

  async getMonitoredDomains(userId: number): Promise<Domain[]> {
    return Array.from(this.domains.values()).filter(
      (domain) => domain.userId === userId && domain.isMonitored
    );
  }

  // Check History
  async getCheckHistory(domainId: number, limit = 10): Promise<CheckHistory[]> {
    const history = Array.from(this.checkHistory.values())
      .filter((check) => check.domainId === domainId)
      .sort((a, b) => b.checkedAt.getTime() - a.checkedAt.getTime());
    
    return limit ? history.slice(0, limit) : history;
  }

  async createCheckHistory(insertCheckHistory: InsertCheckHistory): Promise<CheckHistory> {
    const id = this.currentIds.checkHistory++;
    const now = new Date();
    const checkHistory: CheckHistory = { 
      ...insertCheckHistory, 
      id, 
      checkedAt: now 
    };
    
    this.checkHistory.set(id, checkHistory);
    return checkHistory;
  }

  async getRecentChecks(userId: number, limit = 10): Promise<(CheckHistory & { domainName: string })[]> {
    const userDomains = await this.getDomains(userId);
    const domainIds = userDomains.map((domain) => domain.id);
    
    const checks = Array.from(this.checkHistory.values())
      .filter((check) => domainIds.includes(check.domainId))
      .sort((a, b) => b.checkedAt.getTime() - a.checkedAt.getTime());
    
    const checksWithDomainName = checks.map((check) => {
      const domain = userDomains.find((d) => d.id === check.domainId);
      return {
        ...check,
        domainName: domain?.name || "Unknown Domain"
      };
    });
    
    return limit ? checksWithDomainName.slice(0, limit) : checksWithDomainName;
  }

  // Notifications
  async getNotifications(userId: number, limit = 10): Promise<(Notification & { domainName: string })[]> {
    const userDomains = await this.getDomains(userId);
    const domainMap = new Map(userDomains.map(domain => [domain.id, domain]));
    
    const notifications = Array.from(this.notifications.values())
      .filter((notification) => notification.userId === userId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    
    const notificationsWithDomainName = notifications.map((notification) => {
      const domain = domainMap.get(notification.domainId);
      return {
        ...notification,
        domainName: domain?.name || "Unknown Domain"
      };
    });
    
    return limit ? notificationsWithDomainName.slice(0, limit) : notificationsWithDomainName;
  }

  async createNotification(insertNotification: InsertNotification): Promise<Notification> {
    const id = this.currentIds.notifications++;
    const now = new Date();
    const notification: Notification = { 
      ...insertNotification, 
      id, 
      isRead: false,
      createdAt: now 
    };
    
    this.notifications.set(id, notification);
    return notification;
  }

  async markNotificationAsRead(id: number): Promise<boolean> {
    const notification = this.notifications.get(id);
    if (!notification) return false;
    
    this.notifications.set(id, {
      ...notification,
      isRead: true
    });
    
    return true;
  }

  async markAllNotificationsAsRead(userId: number): Promise<boolean> {
    let success = true;
    
    const userNotifications = Array.from(this.notifications.values())
      .filter(notification => notification.userId === userId && !notification.isRead);
    
    for (const notification of userNotifications) {
      const result = await this.markNotificationAsRead(notification.id);
      if (!result) success = false;
    }
    
    return success;
  }

  async getUnreadNotificationsCount(userId: number): Promise<number> {
    return Array.from(this.notifications.values())
      .filter(notification => notification.userId === userId && !notification.isRead)
      .length;
  }

  // Telegram Settings
  async getTelegramSettings(userId: number): Promise<TelegramSettings | undefined> {
    return Array.from(this.telegramSettings.values()).find(
      (settings) => settings.userId === userId
    );
  }

  async createOrUpdateTelegramSettings(insertSettings: InsertTelegramSettings): Promise<TelegramSettings> {
    const existingSettings = await this.getTelegramSettings(insertSettings.userId);
    
    if (existingSettings) {
      const updatedSettings: TelegramSettings = {
        ...existingSettings,
        ...insertSettings
      };
      
      this.telegramSettings.set(existingSettings.id, updatedSettings);
      return updatedSettings;
    }
    
    const id = this.currentIds.telegramSettings++;
    const settings: TelegramSettings = { ...insertSettings, id };
    this.telegramSettings.set(id, settings);
    return settings;
  }

  // Dashboard data
  async getDashboardStats(userId: number): Promise<{
    totalDomains: number;
    blockedDomains: number;
    monitoringActive: number;
    alerts24h: number;
  }> {
    const userDomains = await this.getDomains(userId);
    const now = new Date();
    const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    
    const alerts24h = Array.from(this.notifications.values())
      .filter(notification => 
        notification.userId === userId && 
        notification.createdAt > yesterday
      ).length;
    
    return {
      totalDomains: userDomains.length,
      blockedDomains: userDomains.filter(domain => domain.status === "blocked").length,
      monitoringActive: userDomains.filter(domain => domain.isMonitored).length,
      alerts24h
    };
  }

  async getRecentBlockedDomains(userId: number, limit = 5): Promise<Domain[]> {
    return Array.from(this.domains.values())
      .filter(domain => domain.userId === userId && domain.status === "blocked")
      .sort((a, b) => {
        if (!a.lastChecked) return 1;
        if (!b.lastChecked) return -1;
        return b.lastChecked.getTime() - a.lastChecked.getTime();
      })
      .slice(0, limit);
  }
}

export const storage = new MemStorage();
