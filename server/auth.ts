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
  // Add your IP addresses here
  // "192.168.1.100",
  // "203.0.113.0/24",
];

function isIPAllowed(ip: string): boolean {
  // Remove IPv6 prefix if present
  const cleanIP = ip.replace(/^::ffff:/, '');
  
  // Check exact matches
  if (ALLOWED_IPS.includes(cleanIP) || ALLOWED_IPS.includes(ip)) {
    return true;
  }
  
  // Check CIDR ranges (basic implementation)
  for (const allowedIP of ALLOWED_IPS) {
    if (allowedIP.includes('/')) {
      const [network, prefix] = allowedIP.split('/');
      // Simple CIDR check - you might want to use a library for production
      if (cleanIP.startsWith(network.split('.').slice(0, parseInt(prefix) / 8).join('.'))) {
        return true;
      }
    }
  }
  
  return false;
}

function ipWhitelistMiddleware(req: any, res: any, next: Function) {
  const clientIP = req.ip || req.connection.remoteAddress || req.socket.remoteAddress || 
    (req.connection as any)?.socket?.remoteAddress || req.headers['x-forwarded-for'];
  
  console.log(`Login attempt from IP: ${clientIP}`);
  
  if (!isIPAllowed(clientIP as string)) {
    console.log(`IP ${clientIP} is not whitelisted`);
    return res.status(403).json({ 
      error: "Access denied. Your IP address is not authorized." 
    });
  }
  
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
      createTableIfMissing: true
    }),
    cookie: {
      maxAge: 7 * 24 * 60 * 60 * 1000, // 1 week
      secure: process.env.NODE_ENV === "production"
    }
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
        return res.status(400).json({ error: "Selected subscription plan does not exist" });
      }

      // Create new user with pending status
      const user = await storage.createUser({
        username,
        email,
        password: await hashPassword(password),
        status: "pending", // User starts with pending status
        role: "admin"
      });
      
      // Create subscription for the user (pending activation)
      await storage.createUserSubscription({
        userId: user.id,
        planId: Number(planId),
        startDate: new Date(),
        isActive: false,
        paymentStatus: "pending"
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
      if (!user) return res.status(401).json({ error: "Invalid username or password" });
      
      // Only allow admin users
      if (user.role !== "admin") {
        return res.status(403).json({ error: "Access denied. Admin access required." });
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
    if (!req.isAuthenticated()) return res.status(401).json({ error: "Not authenticated" });
    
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