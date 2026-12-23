const { Pool } = require('pg');

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL is missing. Add it to your local .env file.');
}

let databaseUrl;

try {
  databaseUrl = new URL(connectionString);
} catch {
  throw new Error('DATABASE_URL must be a valid PostgreSQL connection URL.');
}

const isLocalDatabase = ['localhost', '127.0.0.1', '::1'].includes(
  databaseUrl.hostname
);

const pool = new Pool({
  connectionString,
  // Hosted PostgreSQL providers such as Neon require TLS.
  ssl: isLocalDatabase ? false : { rejectUnauthorized: false }
});

pool.on('error', (error) => {
  console.error('Unexpected database error:', error);
});

module.exports = pool;
