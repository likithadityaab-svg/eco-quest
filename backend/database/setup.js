require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

async function setup() {
  const host = process.env.DB_HOST || 'localhost';
  const port = parseInt(process.env.DB_PORT) || 3306;
  const user = process.env.DB_USER || 'root';
  const password = process.env.DB_PASSWORD || '';
  const dbName = process.env.DB_NAME || 'ecoquest_db';

  console.log(`Connecting to MySQL at ${host}:${port} as ${user}...`);
  const conn = await mysql.createConnection({
    host,
    port,
    user,
    password,
    allowPublicKeyRetrieval: true,
    multipleStatements: true,
  });

  await conn.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`);
  await conn.query(`USE \`${dbName}\`;`);
  console.log(`✅ Database '${dbName}' ready.`);

  const schemaSql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  await conn.query(schemaSql);
  console.log('✅ Schema applied (19 tables).');

  const seedSql = fs.readFileSync(path.join(__dirname, 'seed.sql'), 'utf8');
  await conn.query(seedSql);

  // Ensure demo password 'password123' has a valid bcryptjs hash
  const validHash = await bcrypt.hash('password123', 10);
  await conn.query('UPDATE users SET password_hash = ?', [validHash]);
  console.log('✅ Seed data inserted & demo user passwords set to "password123".');

  await conn.end();
  process.exit(0);
}

setup().catch((err) => {
  console.error('❌ Database setup failed:', err.message);
  process.exit(1);
});
