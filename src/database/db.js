const { Pool } = require('pg');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function initDB() {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS driver_config (
        guild_id   VARCHAR(20) PRIMARY KEY,
        channel_id VARCHAR(20)
      );
    `);
  } finally {
    client.release();
  }
}

module.exports = { pool, initDB };
