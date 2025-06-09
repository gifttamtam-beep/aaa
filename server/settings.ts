import { storage } from "./storage";

interface MonitoringSettings {
  checkInterval: number; // in minutes
  isAutoStart: boolean;
  lastUpdate: Date;
}

class SettingsManager {
  private settings: Map<number, MonitoringSettings> = new Map();

  async getUserMonitoringSettings(userId: number): Promise<MonitoringSettings> {
    // Check if settings are cached
    if (this.settings.has(userId)) {
      return this.settings.get(userId)!;
    }

    // Load from database or set defaults
    const defaultSettings: MonitoringSettings = {
      checkInterval: 15, // 15 minutes default
      isAutoStart: false,
      lastUpdate: new Date()
    };

    this.settings.set(userId, defaultSettings);
    return defaultSettings;
  }

  async updateUserMonitoringSettings(userId: number, settings: Partial<MonitoringSettings>): Promise<MonitoringSettings> {
    const currentSettings = await this.getUserMonitoringSettings(userId);
    const updatedSettings = {
      ...currentSettings,
      ...settings,
      lastUpdate: new Date()
    };

    this.settings.set(userId, updatedSettings);
    console.log(`Updated monitoring settings for user ${userId}:`, updatedSettings);
    
    return updatedSettings;
  }

  async getAllUsersSettings(): Promise<Array<{ userId: number; settings: MonitoringSettings }>> {
    const users = await storage.getAllUsersWithSubscriptions();
    const results = [];

    for (const user of users) {
      if (user.status === 'active') {
        const settings = await this.getUserMonitoringSettings(user.id);
        results.push({ userId: user.id, settings });
      }
    }

    return results;
  }
}

export const settingsManager = new SettingsManager();