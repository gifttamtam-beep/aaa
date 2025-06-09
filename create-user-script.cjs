
const { Pool, neonConfig } = require('@neondatabase/serverless');
const { scrypt, randomBytes } = require('crypto');
const { promisify } = require('util');
const ws = require('ws');

// Configure WebSocket for Neon
neonConfig.webSocketConstructor = ws;

const scryptAsync = promisify(scrypt);

// Initialize pool with DATABASE_URL
const pool = new Pool({ 
  connectionString: process.env.DATABASE_URL 
});

async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const buf = await scryptAsync(password, salt, 64);
  return `${buf.toString("hex")}.${salt}`;
}

async function createUser() {
  try {
    const hashedPassword = await hashPassword('puma123');
    
    const result = await pool.query(
      `INSERT INTO users (username, password, role, status, created_at) 
       VALUES ($1, $2, $3, $4, NOW()) 
       ON CONFLICT (username) DO UPDATE SET 
       password = EXCLUDED.password,
       role = EXCLUDED.role,
       status = EXCLUDED.status
       RETURNING id, username, role, status`,
      ['puma', hashedPassword, 'admin', 'active']
    );
    
    console.log('User created successfully:', result.rows[0]);
    process.exit(0);
  } catch (error) {
    console.error('Error creating user:', error);
    process.exit(1);
  }
}

createUser();
