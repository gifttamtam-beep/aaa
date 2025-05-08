import { pgTable, text, serial, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  telegramChatId: text("telegram_chat_id"),
  telegramUsername: text("telegram_username"),
});

export const domains = pgTable("domains", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  userId: integer("user_id").notNull(),
  isMonitored: boolean("is_monitored").default(false).notNull(),
  lastChecked: timestamp("last_checked"),
  status: text("status").default("unknown").notNull(), // "blocked", "accessible", "unknown"
  responseTime: integer("response_time"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const checkHistory = pgTable("check_history", {
  id: serial("id").primaryKey(),
  domainId: integer("domain_id").notNull(),
  status: text("status").notNull(), // "blocked", "accessible", "error"
  responseTime: integer("response_time"),
  checkedAt: timestamp("checked_at").defaultNow().notNull(),
});

export const notifications = pgTable("notifications", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  domainId: integer("domain_id").notNull(),
  message: text("message").notNull(),
  isRead: boolean("is_read").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const telegramSettings = pgTable("telegram_settings", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().unique(),
  notifyBlocked: boolean("notify_blocked").default(true).notNull(),
  notifyUnblocked: boolean("notify_unblocked").default(true).notNull(),
  dailySummary: boolean("daily_summary").default(true).notNull(),
});

// Insert schemas
export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
  telegramChatId: true,
  telegramUsername: true,
});

export const insertDomainSchema = createInsertSchema(domains).pick({
  name: true,
  userId: true,
  isMonitored: true,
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

// Domain check result schema
export const domainCheckResultSchema = z.object({
  name: z.string(),
  status: z.enum(["blocked", "accessible", "error"]),
  responseTime: z.number().optional(),
  checkedAt: z.date().optional(),
});

// Types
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

export type DomainCheckResult = z.infer<typeof domainCheckResultSchema>;
