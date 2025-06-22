import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  role: text("role", { enum: ["admin"] }).default("admin").notNull(),
  status: text("status", { enum: ["pending", "active", "suspended"] }).default("pending").notNull(),
  email: text("email"),
  telegramChatId: text("telegram_chat_id"),
  telegramUsername: text("telegram_username"),
  createdAt: integer("created_at", { mode: "timestamp" }).defaultNow().notNull(),
});

export const domains = sqliteTable("domains", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  userId: integer("user_id").notNull(),
  isMonitored: integer("is_monitored", { mode: "boolean" }).default(false).notNull(),
  lastChecked: integer("last_checked", { mode: "timestamp" }),
  status: text("status").default("unknown").notNull(), // "blocked", "accessible", "unknown"
  responseTime: integer("response_time"),
  createdAt: integer("created_at", { mode: "timestamp" }).defaultNow().notNull(),
});

export const checkHistory = sqliteTable("check_history", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  domainId: integer("domain_id").notNull(),
  status: text("status").notNull(), // "blocked", "accessible", "error"
  responseTime: integer("response_time"),
  checkedAt: integer("checked_at", { mode: "timestamp" }).defaultNow().notNull(),
});

export const notifications = sqliteTable("notifications", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull(),
  domainId: integer("domain_id").notNull(),
  message: text("message").notNull(),
  isRead: integer("is_read", { mode: "boolean" }).default(false).notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).defaultNow().notNull(),
});

export const telegramSettings = sqliteTable("telegram_settings", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull().unique(),
  notifyBlocked: integer("notify_blocked", { mode: "boolean" }).default(true).notNull(),
  notifyUnblocked: integer("notify_unblocked", { mode: "boolean" }).default(true).notNull(),
  dailySummary: integer("daily_summary", { mode: "boolean" }).default(true).notNull(),
});

export const subscriptionPlans = sqliteTable("subscription_plans", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  type: text("type", { enum: ["basic", "pro", "enterprise"] }).notNull(),
  price: integer("price").notNull(),
  maxDomains: integer("max_domains").notNull(),
  checkFrequency: integer("check_frequency").notNull(),
  telegramNotifications: integer("telegram_notifications", { mode: "boolean" }).default(false).notNull(),
  emailNotifications: integer("email_notifications", { mode: "boolean" }).default(false).notNull(),
  apiAccess: integer("api_access", { mode: "boolean" }).default(false).notNull(),
  description: text("description"),
  createdAt: integer("created_at", { mode: "timestamp" }).defaultNow().notNull(),
});

export const userSubscriptions = sqliteTable("user_subscriptions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull(),
  planId: integer("plan_id").notNull(),
  startDate: integer("start_date", { mode: "timestamp" }).defaultNow().notNull(),
  endDate: integer("end_date", { mode: "timestamp" }),
  isActive: integer("is_active", { mode: "boolean" }).default(false).notNull(),
  paymentStatus: text("payment_status").default("pending").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).defaultNow().notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
  role: true,
  status: true,
  email: true,
  telegramChatId: true,
  telegramUsername: true,
});

export const insertDomainSchema = createInsertSchema(domains).pick({
  name: true,
  userId: true,
  isMonitored: true,
  status: true,
});

export const insertCheckHistorySchema = createInsertSchema(checkHistory).pick({
  domainId: true,
  status: true,
  responseTime: true,
});

export const insertNotificationSchema = createInsertSchema(notifications).pick({
  userId: true,
  domainId: true,
  message: true,
});

export const insertTelegramSettingsSchema = createInsertSchema(telegramSettings).pick({
  userId: true,
  notifyBlocked: true,
  notifyUnblocked: true,
  dailySummary: true,
});

export const insertSubscriptionPlanSchema = createInsertSchema(subscriptionPlans).pick({
  name: true,
  type: true,
  price: true,
  maxDomains: true,
  checkFrequency: true,
  telegramNotifications: true,
  emailNotifications: true,
  apiAccess: true,
  description: true,
});

export const insertUserSubscriptionSchema = createInsertSchema(userSubscriptions).pick({
  userId: true,
  planId: true,
  startDate: true,
  endDate: true,
  isActive: true,
  paymentStatus: true,
});

export const domainCheckResultSchema = z.object({
  domain: z.string(),
  status: z.enum(["blocked", "accessible", "error"]),
  responseTime: z.number().optional(),
  error: z.string().optional(),
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export type InsertDomain = z.infer<typeof insertDomainSchema>;
export type Domain = typeof domains.$inferSelect;

export type InsertCheckHistory = z.infer<typeof insertCheckHistorySchema>;
export type CheckHistory = typeof checkHistory.$inferSelect;

export type InsertNotification = z.infer<typeof insertNotificationSchema>;
export type Notification = typeof notifications.$inferSelect;

export type InsertTelegramSettings = z.infer<typeof insertTelegramSettingsSchema>;
export type TelegramSettings = typeof telegramSettings.$inferSelect;

export type InsertSubscriptionPlan = z.infer<typeof insertSubscriptionPlanSchema>;
export type SubscriptionPlan = typeof subscriptionPlans.$inferSelect;

export type InsertUserSubscription = z.infer<typeof insertUserSubscriptionSchema>;
export type UserSubscription = typeof userSubscriptions.$inferSelect;

export type DomainCheckResult = z.infer<typeof domainCheckResultSchema>;

export type DomainStatus = "blocked" | "accessible" | "unknown" | "error";