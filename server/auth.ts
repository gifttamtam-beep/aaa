import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { Express } from "express";
import session from "express-session";
import { scrypt, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { storage } from "./storage";
import { User as SelectUser } from "@shared/schema";
import connectPg from "connect-pg-simple";
import { pool } from "./db";

declare global {
  namespace Express {
    interface User extends SelectUser {}
  }
}

const scryptAsync = promisify(scrypt);

// IP Whitelist - Add your allowed IPs here
const ALLOWED_IPS = [
  "127.0.0.1",
  "::1",
  "localhost",
  "2001:4860:7:806::ff",
  "10.82.10.108",
  "125.161.253.209",
  "159.65.6.167",
  "203.189.159.161",
  "180.243.15.52",
  "10.84.7.170",
  // Add your IP addresses here
  // "192.168.1.100",
  // "203.0.113.0/24",
];

function isIPAllowed(ip: string): boolean {
  if (!ip) return false;

  // Handle different IP formats
  const cleanIP = ip.replace(/^::ffff:/, ""); // Remove IPv6 prefix for IPv4-mapped addresses
  const originalIP = ip;

  // Check exact matches for both original and cleaned IP
  if (ALLOWED_IPS.includes(cleanIP) || ALLOWED_IPS.includes(originalIP)) {
    return true;
  }

  // Check if it's an array of IPs (from X-Forwarded-For header)
  if (typeof ip === "string" && ip.includes(",")) {
    const ips = ip.split(",").map((i) => i.trim());
    for (const singleIP of ips) {
      const cleanSingleIP = singleIP.replace(/^::ffff:/, "");
      if (
        ALLOWED_IPS.includes(cleanSingleIP) ||
        ALLOWED_IPS.includes(singleIP)
      ) {
        return true;
      }
    }
  }

  // Check CIDR ranges (basic implementation)
  for (const allowedIP of ALLOWED_IPS) {
    if (allowedIP.includes("/")) {
      const [network, prefix] = allowedIP.split("/");
      // Simple CIDR check for IPv4
      if (cleanIP.includes(".") && network.includes(".")) {
        const prefixLength = parseInt(prefix);
        const networkParts = network.split(".");
        const ipParts = cleanIP.split(".");

        if (networkParts.length === 4 && ipParts.length === 4) {
          const bytesToCheck = Math.floor(prefixLength / 8);
          let match = true;
          for (let i = 0; i < bytesToCheck; i++) {
            if (networkParts[i] !== ipParts[i]) {
              match = false;
              break;
            }
          }
          if (match) return true;
        }
      }
    }
  }

  return false;
}

function ipWhitelistMiddleware(req: any, res: any, next: Function) {
  // Get client IP from various sources
  const clientIP =
    req.headers["x-forwarded-for"] ||
    req.ip ||
    req.connection.remoteAddress ||
    req.socket.remoteAddress ||
    (req.connection as any)?.socket?.remoteAddress;

  console.log(`Login attempt from IP: ${clientIP}`);
  console.log(`Request headers:`, {
    "x-forwarded-for": req.headers["x-forwarded-for"],
    "x-real-ip": req.headers["x-real-ip"],
    "req.ip": req.ip,
  });

  if (!isIPAllowed(clientIP as string)) {
    console.log(`IP ${clientIP} is not whitelisted`);
    return res.status(403).json({
      error: "Access denied. Your IP address is not authorized.",
    });
  }

  console.log(`IP ${clientIP} is whitelisted - access granted`);
  next();
}

async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

async function comparePasswords(supplied: string, stored: string) {
  const [hashed, salt] = stored.split(".");
  const hashedBuf = Buffer.from(hashed, "hex");
  const suppliedBuf = (await scryptAsync(supplied, salt, 64)) as Buffer;
  return timingSafeEqual(hashedBuf, suppliedBuf);
}

export function setupAuth(app: Express) {
  const PostgresSessionStore = connectPg(session);

  const sessionSettings: session.SessionOptions = {
    secret: process.env.SESSION_SECRET || "nawala-checker-secret",
    resave: false,
    saveUninitialized: false,
    store: new PostgresSessionStore({
      pool,
      createTableIfMissing: true,
    }),
    cookie: {
      maxAge: 7 * 24 * 60 * 60 * 1000, // 1 week
      secure: process.env.NODE_ENV === "production",
    },
  };

  app.set("trust proxy", 1);
  app.use(session(sessionSettings));
  app.use(passport.initialize());
  app.use(passport.session());

  passport.use(
    new LocalStrategy(async (username, password, done) => {
      try {
        const user = await storage.getUserByUsername(username);
        if (!user || !(await comparePasswords(password, user.password))) {
          return done(null, false);
        } else {
          return done(null, user);
        }
      } catch (error) {
        // Handle database sleep error specifically
        if (error.message && error.message.includes("endpoint is disabled")) {
          console.log("Database is sleeping, authentication failed temporarily");
          return done(null, false, { message: "Database is temporarily unavailable. Please try again in a moment." });
        }
        return done(error);
      }
    }),
  );

  passport.serializeUser((user, done) => done(null, user.id));
  passport.deserializeUser(async (id: number, done) => {
    try {
      const user = await storage.getUser(id);
      done(null, user);
    } catch (error) {
      done(error);
    }
  });

  app.post("/api/register", async (req, res, next) => {
    try {
      const { username, email, password, planId } = req.body;

      if (!username || !password || !email || !planId) {
        return res.status(400).json({ error: "All fields are required" });
      }

      // Check if user already exists
      const existingUser = await storage.getUserByUsername(username);
      if (existingUser) {
        return res.status(400).json({ error: "Username already exists" });
      }

      // Check if plan exists
      const plan = await storage.getSubscriptionPlan(Number(planId));
      if (!plan) {
        return res
          .status(400)
          .json({ error: "Selected subscription plan does not exist" });
      }

      // Create new user with pending status
      const user = await storage.createUser({
        username,
        email,
        password: await hashPassword(password),
        status: "pending", // User starts with pending status
        role: "admin",
      });

      // Create subscription for the user (pending activation)
      await storage.createUserSubscription({
        userId: user.id,
        planId: Number(planId),
        startDate: new Date(),
        isActive: false,
        paymentStatus: "pending",
      });

      // Log the user in
      req.login(user, (err: any) => {
        if (err) return next(err);
        // Create a copy without the password
        const { password, ...userResponse } = user;
        res.status(201).json(userResponse);
      });
    } catch (error) {
      next(error);
    }
  });

  app.post("/api/login", ipWhitelistMiddleware, (req, res, next) => {
    passport.authenticate("local", (err: any, user: any, info: any) => {
      if (err) return next(err);
      if (!user) {
        const message = info?.message || "Invalid username or password";
        if (message.includes("Database is temporarily unavailable")) {
          return res.status(503).json({ error: message });
        }
        return res.status(401).json({ error: message });
      }

      // Only allow admin users
      if (user.role !== "admin") {
        return res
          .status(403)
          .json({ error: "Access denied. Admin access required." });
      }

      req.login(user, (err: any) => {
        if (err) return next(err);
        // Create a copy without the password
        const { password, ...userResponse } = user;
        res.status(200).json(userResponse);
      });
    })(req, res, next);
  });

  app.post("/api/logout", (req, res, next) => {
    req.logout((err) => {
      if (err) return next(err);
      res.sendStatus(200);
    });
  });

  app.get("/api/user", (req, res) => {
    if (!req.isAuthenticated())
      return res.status(401).json({ error: "Not authenticated" });

    // Create a copy without the password
    const { password, ...userResponse } = req.user as SelectUser;
    res.json(userResponse);
  });

  function ensureAuthenticated(req: any, res: any, next: Function) {
    if (req.isAuthenticated()) return next();
    return res.status(401).json({ error: "Not authenticated" });
  }

  // Auth middleware
  app.use("/api/domains", ensureAuthenticated);
  app.use("/api/dashboard", ensureAuthenticated);
  app.use("/api/history", ensureAuthenticated);
  app.use("/api/notifications", ensureAuthenticated);
  app.use("/api/telegram", ensureAuthenticated);
}
