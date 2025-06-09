import { storage } from "./storage";
import axios from "axios";

interface MonitoringConfig {
  checkInterval: number; // minutes
  maxConcurrentChecks: number;
  retryAttempts: number;
  retryDelay: number; // ms
}

const DEFAULT_CONFIG: MonitoringConfig = {
  checkInterval: 15, // 15 minutes default
  maxConcurrentChecks: 5,
  retryAttempts: 3,
  retryDelay: 1000
};

class DomainMonitoringService {
  private config: MonitoringConfig;
  private activeIntervals: Map<number, NodeJS.Timeout> = new Map();
  private isRunning: boolean = false;

  constructor(config: MonitoringConfig = DEFAULT_CONFIG) {
    this.config = config;
  }

  async checkDomain(domain: string): Promise<{
    status: "blocked" | "accessible" | "error";
    responseTime: number;
  }> {
    try {
      const startTime = Date.now();
      
      // Make a request to the Nawala API
      const response = await axios.get(`https://check.skiddle.id/?domain=${domain}`, {
        timeout: 10000,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
      });
      const responseTime = Date.now() - startTime;
      
      // Check if the response contains the domain and blocked status
      if (response.data && response.data[domain] && typeof response.data[domain].blocked === 'boolean') {
        const blocked = response.data[domain].blocked;
        return {
          status: blocked ? "blocked" : "accessible",
          responseTime
        };
      } else {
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

  async checkDomainWithRetry(domain: string): Promise<{
    status: "blocked" | "accessible" | "error";
    responseTime: number;
  }> {
    let lastError;
    
    for (let attempt = 1; attempt <= this.config.retryAttempts; attempt++) {
      try {
        const result = await this.checkDomain(domain);
        if (result.status !== "error") {
          return result;
        }
        lastError = new Error(`Domain check returned error status`);
      } catch (error) {
        lastError = error;
        if (attempt < this.config.retryAttempts) {
          await new Promise(resolve => setTimeout(resolve, this.config.retryDelay * attempt));
        }
      }
    }
    
    console.error(`Failed to check domain ${domain} after ${this.config.retryAttempts} attempts:`, lastError);
    return {
      status: "error",
      responseTime: 0
    };
  }

  async checkAllMonitoredDomains(): Promise<void> {
    try {
      console.log('Starting domain monitoring check at', new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }));
      
      // Get all users to check their monitored domains
      const users = await storage.getAllUsersWithSubscriptions();
      
      for (const user of users) {
        if (user.status !== 'active') continue;
        
        const monitoredDomains = await storage.getMonitoredDomains(user.id);
        
        if (monitoredDomains.length === 0) continue;
        
        console.log(`Checking ${monitoredDomains.length} monitored domains for user ${user.username}`);
        
        // Process domains in batches to avoid overwhelming the API
        const batches = this.chunkArray(monitoredDomains, this.config.maxConcurrentChecks);
        
        for (const batch of batches) {
          const checkPromises = batch.map(async (domain) => {
            const result = await this.checkDomainWithRetry(domain.name);
            
            // Get current Jakarta time
            const jakartaTime = new Date().toLocaleString('id-ID', { 
              timeZone: 'Asia/Jakarta',
              year: 'numeric',
              month: '2-digit',
              day: '2-digit',
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit'
            });
            
            const currentTime = new Date();
            
            // Update domain status
            await storage.updateDomain(domain.id, {
              status: result.status,
              lastChecked: currentTime,
              responseTime: result.responseTime
            });
            
            // Create check history
            await storage.createCheckHistory({
              domainId: domain.id,
              status: result.status,
              responseTime: result.responseTime
            });
            
            // Check if status changed to blocked
            if (result.status === "blocked" && domain.status !== "blocked") {
              // Create notification
              await storage.createNotification({
                userId: user.id,
                domainId: domain.id,
                message: `Domain ${domain.name} has been blocked by Internet Positif at ${jakartaTime} WIB`
              });
              
              console.log(`🚨 BLOCKED: ${domain.name} - ${jakartaTime} WIB`);
            }
            // Check if status changed to accessible
            else if (result.status === "accessible" && domain.status === "blocked") {
              await storage.createNotification({
                userId: user.id,
                domainId: domain.id,
                message: `Domain ${domain.name} is now accessible again at ${jakartaTime} WIB`
              });
              
              console.log(`✅ UNBLOCKED: ${domain.name} - ${jakartaTime} WIB`);
            }
            
            console.log(`Checked ${domain.name}: ${result.status} (${result.responseTime}ms) at ${jakartaTime} WIB`);
          });
          
          await Promise.all(checkPromises);
          
          // Small delay between batches
          if (batches.indexOf(batch) < batches.length - 1) {
            await new Promise(resolve => setTimeout(resolve, 2000));
          }
        }
      }
      
      console.log('Domain monitoring check completed at', new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }));
    } catch (error) {
      console.error('Error in domain monitoring:', error);
    }
  }

  startMonitoring(intervalMinutes: number = this.config.checkInterval): void {
    if (this.isRunning) {
      console.log('Monitoring is already running');
      return;
    }
    
    this.isRunning = true;
    this.config.checkInterval = intervalMinutes;
    console.log(`Starting real-time domain monitoring with ${intervalMinutes} minute intervals`);
    
    // Run initial check
    this.checkAllMonitoredDomains();
    
    // Set up recurring checks
    const interval = setInterval(() => {
      this.checkAllMonitoredDomains();
    }, intervalMinutes * 60 * 1000);
    
    this.activeIntervals.set(0, interval);
    
    console.log(`Domain monitoring started - next check in ${intervalMinutes} minutes`);
  }

  stopMonitoring(): void {
    this.isRunning = false;
    
    Array.from(this.activeIntervals.values()).forEach(interval => {
      clearInterval(interval);
    });
    
    this.activeIntervals.clear();
    console.log('Domain monitoring stopped');
  }

  restartMonitoring(intervalMinutes: number = this.config.checkInterval): void {
    this.stopMonitoring();
    setTimeout(() => {
      this.startMonitoring(intervalMinutes);
    }, 1000);
  }

  getStatus(): { isRunning: boolean; intervalCount: number; nextCheck?: string; currentInterval: number } {
    const nextCheckTime = new Date(Date.now() + (this.config.checkInterval * 60 * 1000));
    const nextCheckJakarta = nextCheckTime.toLocaleString('id-ID', { 
      timeZone: 'Asia/Jakarta',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
    
    return {
      isRunning: this.isRunning,
      intervalCount: this.activeIntervals.size,
      currentInterval: this.config.checkInterval,
      nextCheck: this.isRunning ? `${nextCheckJakarta} WIB` : undefined
    };
  }

  private chunkArray<T>(array: T[], size: number): T[][] {
    const chunks: T[][] = [];
    for (let i = 0; i < array.length; i += size) {
      chunks.push(array.slice(i, i + size));
    }
    return chunks;
  }
}

export const monitoringService = new DomainMonitoringService();

// Don't auto-start monitoring - let users control it through the UI