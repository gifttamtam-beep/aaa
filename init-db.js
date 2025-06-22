import { db } from './server/db.ts';
import { sql } from 'drizzle-orm';

async function initializeDatabase() {
  try {
    console.log('Initializing database schema...');
    
    // Create enums first
    await db.execute(sql`CREATE TYPE "public"."subscription_type" AS ENUM('basic', 'pro', 'enterprise')`);
    await db.execute(sql`CREATE TYPE "public"."user_role" AS ENUM('admin')`);
    await db.execute(sql`CREATE TYPE "public"."user_status" AS ENUM('pending', 'active', 'suspended')`);
    
    // Create tables
    await db.execute(sql`
      CREATE TABLE "check_history" (
        "id" serial PRIMARY KEY NOT NULL,
        "domain_id" integer NOT NULL,
        "status" text NOT NULL,
        "response_time" integer,
        "checked_at" timestamp DEFAULT now() NOT NULL
      )
    `);
    
    await db.execute(sql`
      CREATE TABLE "domains" (
        "id" serial PRIMARY KEY NOT NULL,
        "name" text NOT NULL,
        "user_id" integer NOT NULL,
        "is_monitored" boolean DEFAULT false NOT NULL,
        "last_checked" timestamp,
        "status" text DEFAULT 'unknown' NOT NULL,
        "response_time" integer,
        "created_at" timestamp DEFAULT now() NOT NULL
      )
    `);
    
    await db.execute(sql`
      CREATE TABLE "notifications" (
        "id" serial PRIMARY KEY NOT NULL,
        "user_id" integer NOT NULL,
        "domain_id" integer NOT NULL,
        "message" text NOT NULL,
        "is_read" boolean DEFAULT false NOT NULL,
        "created_at" timestamp DEFAULT now() NOT NULL
      )
    `);
    
    await db.execute(sql`
      CREATE TABLE "subscription_plans" (
        "id" serial PRIMARY KEY NOT NULL,
        "name" text NOT NULL,
        "type" "subscription_type" NOT NULL,
        "price" integer NOT NULL,
        "max_domains" integer NOT NULL,
        "check_frequency" integer NOT NULL,
        "telegram_notifications" boolean DEFAULT false NOT NULL,
        "email_notifications" boolean DEFAULT false NOT NULL,
        "api_access" boolean DEFAULT false NOT NULL,
        "description" text,
        "created_at" timestamp DEFAULT now() NOT NULL
      )
    `);
    
    await db.execute(sql`
      CREATE TABLE "telegram_settings" (
        "id" serial PRIMARY KEY NOT NULL,
        "user_id" integer NOT NULL,
        "notify_blocked" boolean DEFAULT true NOT NULL,
        "notify_unblocked" boolean DEFAULT true NOT NULL,
        "daily_summary" boolean DEFAULT true NOT NULL,
        CONSTRAINT "telegram_settings_user_id_unique" UNIQUE("user_id")
      )
    `);
    
    await db.execute(sql`
      CREATE TABLE "user_subscriptions" (
        "id" serial PRIMARY KEY NOT NULL,
        "user_id" integer NOT NULL,
        "plan_id" integer NOT NULL,
        "start_date" timestamp DEFAULT now() NOT NULL,
        "end_date" timestamp,
        "is_active" boolean DEFAULT false NOT NULL,
        "payment_status" text DEFAULT 'pending' NOT NULL,
        "created_at" timestamp DEFAULT now() NOT NULL
      )
    `);
    
    await db.execute(sql`
      CREATE TABLE "users" (
        "id" serial PRIMARY KEY NOT NULL,
        "username" text NOT NULL,
        "password" text NOT NULL,
        "role" "user_role" DEFAULT 'admin' NOT NULL,
        "status" "user_status" DEFAULT 'pending' NOT NULL,
        "email" text,
        "telegram_chat_id" text,
        "telegram_username" text,
        "created_at" timestamp DEFAULT now() NOT NULL,
        CONSTRAINT "users_username_unique" UNIQUE("username")
      )
    `);
    
    console.log('Database schema initialized successfully!');
    process.exit(0);
  } catch (error) {
    if (error.message.includes('already exists')) {
      console.log('Database schema already exists, skipping initialization');
      process.exit(0);
    }
    console.error('Failed to initialize database:', error.message);
    process.exit(1);
  }
}

initializeDatabase();