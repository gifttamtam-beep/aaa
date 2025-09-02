const { scrypt, randomBytes } = require('crypto');
const { promisify } = require('util');
const Database = require('better-sqlite3');
const { drizzle } = require('drizzle-orm/better-sqlite3');
const { sqliteTable, text, integer } = require('drizzle-orm/sqlite-core');
const { eq } = require('drizzle-orm/expressions');

const scryptAsync = promisify(scrypt);

// Define users table schema
const users = sqliteTable("users", {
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

// Initialize database
const sqlite = new Database('./database.db');
const db = drizzle(sqlite);

// Hash password with salt
async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const buf = await scryptAsync(password, salt, 64);
  return `${buf.toString("hex")}.${salt}`;
}

// Add or update user
async function upsertUser(username, plainPassword, role = "admin", status = "active") {
  const hashedPassword = await hashPassword(plainPassword);
  const result = await db.insert(users).values({
    username,
    password: hashedPassword,
    role,
    status,
  }).onConflictDoUpdate({
    target: users.username,
    set: {
      password: hashedPassword,
      role,
      status,
    }
  }).returning();
  console.log(`✅ User '${username}' added/updated:`, result[0]);
}

// Delete user by username
async function deleteUser(username) {
  const result = await db.delete(users).where(eq(users.username, username)).returning();
  if (result.length > 0) {
    console.log(`🗑️ User '${username}' deleted.`);
  } else {
    console.log(`⚠️ User '${username}' not found.`);
  }
}

// Rename user
async function renameUser(oldUsername, newUsername) {
  const existing = await db.select().from(users).where(eq(users.username, newUsername));
  if (existing.length > 0) {
    console.log(`❌ Username '${newUsername}' already exists.`);
    return;
  }

  const result = await db.update(users)
    .set({ username: newUsername })
    .where(eq(users.username, oldUsername))
    .returning();

  if (result.length > 0) {
    console.log(`🔁 Username '${oldUsername}' updated to '${newUsername}'.`);
  } else {
    console.log(`⚠️ User '${oldUsername}' not found.`);
  }
}

// Main handler
async function main() {
  const args = process.argv.slice(2);
  const [action, ...params] = args;

  try {
    if (action === 'add' || action === 'update') {
      const [username, password] = params;
      if (!username || !password) {
        console.log("Usage: node manage.cjs add|update <username> <password>");
        return;
      }
      await upsertUser(username, password);
    } else if (action === 'delete') {
      const [username] = params;
      if (!username) {
        console.log("Usage: node manage.cjs delete <username>");
        return;
      }
      await deleteUser(username);
    } else if (action === 'rename') {
      const [oldUsername, newUsername] = params;
      if (!oldUsername || !newUsername) {
        console.log("Usage: node manage.cjs rename <oldUsername> <newUsername>");
        return;
      }
      await renameUser(oldUsername, newUsername);
    } else {
      console.log("❌ Unknown action. Use one of: add, update, delete, rename");
    }
  } catch (err) {
    console.error("❌ Error:", err.message);
  } finally {
    sqlite.close();
    process.exit(0);
  }
}

main();
