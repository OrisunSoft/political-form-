import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

function getDbConfig() {
  if (process.env.DATABASE_URL) {
    const parsed = new URL(process.env.DATABASE_URL);
    return {
      host: parsed.hostname || '127.0.0.1',
      port: Number(parsed.port || 3306),
      user: decodeURIComponent(parsed.username || 'root'),
      password: decodeURIComponent(parsed.password || ''),
      database: parsed.pathname.replace(/^\//, '') || 'swaraj_saarthi',
    };
  }
  return {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD ?? '',
    database: process.env.DB_NAME || 'swaraj_saarthi',
  };
}

let pool;

export async function initDatabase() {
  const cfg = getDbConfig();
  const poolConfig = {
    ...cfg,
    waitForConnections: true,
    connectionLimit: 50,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 10000,
    charset: 'utf8mb4',
    // Return DATE columns (dob) as 'YYYY-MM-DD' so time zones cannot shift the day
    dateStrings: ['DATE'],
  };

  pool = mysql.createPool(poolConfig);

  try {
    await pool.query('SELECT 1');
  } catch (err) {
    // On local dev, create the database if it doesn't exist yet.
    // On managed/shared hosts (like Hostinger), the DB already exists and CREATE DATABASE may be restricted.
    if (err.code === 'ER_BAD_DB_ERROR') {
      const bootstrapConn = await mysql.createConnection({
        host: cfg.host,
        port: cfg.port,
        user: cfg.user,
        password: cfg.password,
      });
      await bootstrapConn.query(
        `CREATE DATABASE IF NOT EXISTS \`${cfg.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
      );
      await bootstrapConn.end();
    } else {
      throw err;
    }
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS registrations (
      id INT AUTO_INCREMENT PRIMARY KEY,
      membership_id VARCHAR(32) NOT NULL UNIQUE,
      name VARCHAR(100) NOT NULL,
      dob DATE NOT NULL,
      gender ENUM('Female', 'Male', 'Other', 'Prefer not to say') NOT NULL,
      blood_group VARCHAR(10) NULL DEFAULT NULL,
      mobile VARCHAR(10) NOT NULL UNIQUE,
      aadhaar_no VARCHAR(12) NULL,
      address VARCHAR(300) NOT NULL,
      area VARCHAR(120) NOT NULL,
      taluka VARCHAR(120) NOT NULL,
      district VARCHAR(120) NOT NULL,
      state VARCHAR(80) NOT NULL DEFAULT 'Maharashtra',
      pin VARCHAR(6) NOT NULL,
      role VARCHAR(60) NULL DEFAULT NULL,
      role_district VARCHAR(120) NULL DEFAULT NULL,
      role_area VARCHAR(120) NULL DEFAULT NULL,
      photo LONGTEXT NOT NULL,
      consent BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_district (district),
      INDEX idx_taluka (taluka),
      INDEX idx_role (role),
      INDEX idx_created_at (created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  // Safe migration for existing tables without aadhaar_no
  const [aadhaarCol] = await pool.query("SHOW COLUMNS FROM registrations LIKE 'aadhaar_no'");
  if (aadhaarCol.length === 0) {
    await pool.query('ALTER TABLE registrations ADD COLUMN aadhaar_no VARCHAR(12) NULL AFTER mobile');
  }

  const [bloodCol] = await pool.query("SHOW COLUMNS FROM registrations LIKE 'blood_group'");
  if (bloodCol.length === 0) {
    await pool.query('ALTER TABLE registrations ADD COLUMN blood_group VARCHAR(10) NULL DEFAULT NULL AFTER gender');
  }

  // Posts are assigned by an admin, so a new registration starts without one.
  // Older tables allowed only four fixed roles; those values stay valid post codes.
  const [[roleCol]] = await pool.query("SHOW COLUMNS FROM registrations LIKE 'role'");
  if (roleCol.Null === 'NO' || /^enum/i.test(roleCol.Type)) {
    await pool.query('ALTER TABLE registrations MODIFY COLUMN role VARCHAR(60) NULL DEFAULT NULL');
  }
  const [roleAreaCol] = await pool.query("SHOW COLUMNS FROM registrations LIKE 'role_area'");
  if (roleAreaCol.length === 0) {
    await pool.query(
      `ALTER TABLE registrations
       ADD COLUMN role_district VARCHAR(120) NULL DEFAULT NULL AFTER role,
       ADD COLUMN role_area VARCHAR(120) NULL DEFAULT NULL AFTER role_district`
    );
  }

  // Ensure fast B-tree indexes exist for high-speed search
  const [indexes] = await pool.query('SHOW INDEX FROM registrations');
  const existingIdx = new Set(indexes.map((i) => i.Key_name));
  if (!existingIdx.has('idx_aadhaar')) {
    await pool.query('CREATE INDEX idx_aadhaar ON registrations (aadhaar_no)');
  }
  if (!existingIdx.has('idx_name')) {
    await pool.query('CREATE INDEX idx_name ON registrations (name)');
  }
  if (!existingIdx.has('idx_pin')) {
    await pool.query('CREATE INDEX idx_pin ON registrations (pin)');
  }

  return pool;
}

export function getPool() {
  if (!pool) {
    throw new Error('Database pool not initialized. Call initDatabase() first.');
  }
  return pool;
}
