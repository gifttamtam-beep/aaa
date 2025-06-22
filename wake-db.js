import { Pool, neonConfig } from '@neondatabase/serverless';
import ws from 'ws';

neonConfig.webSocketConstructor = ws;

async function wakeDatabase() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  
  try {
    console.log('Attempting to wake database...');
    const client = await pool.connect();
    await client.query('SELECT 1');
    console.log('Database is awake!');
    client.release();
    pool.end();
  } catch (error) {
    console.log('Database wake attempt failed:', error.message);
    if (error.message.includes('endpoint is disabled')) {
      console.log('Database is still sleeping, waiting...');
      setTimeout(() => wakeDatabase(), 5000);
    }
  }
}

wakeDatabase();