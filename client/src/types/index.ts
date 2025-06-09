export type DomainStatus = "blocked" | "accessible" | "unknown" | "error";

export interface Domain {
  id: number;
  name: string;
  userId: number;
  isMonitored: boolean;
  lastChecked: string | null;
  status: DomainStatus;
  responseTime: number | null;
  createdAt: string;
}

export interface CheckHistory {
  id: number;
  domainId: number;
  status: DomainStatus;
  responseTime: number | null;
  checkedAt: string;
}

export interface CheckHistoryWithDomain extends CheckHistory {
  domainName: string;
}

export interface Notification {
  id: number;
  userId: number;
  domainId: number;
  domainName: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface TelegramSettings {
  id: number;
  userId: number;
  notifyBlocked: boolean;
  notifyUnblocked: boolean;
  dailySummary: boolean;
}

export interface DashboardStats {
  totalDomains: number;
  blockedDomains: number;
  monitoringActive: number;
  alerts24h: number;
}

export interface DomainCheckRequest {
  domains: string[];
}

export interface DomainCheckResult {
  name: string;
  status: DomainStatus;
  responseTime?: number;
  checkedAt?: string;
  message?: string;
}

export interface NotificationCount {
  count: number;
}
