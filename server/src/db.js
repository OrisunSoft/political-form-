import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const DB_HOST = process.env.DB_HOST || 'localhost';
const DB_PORT = Number(process.env.DB_PORT || 3306);
const DB_USER = process.env.DB_USER || 'root';
const DB_PASSWORD = process.env.DB_PASSWORD ?? '';
const DB_NAME = process.env.DB_NAME || 'swaraj_saarthi';

let pool;

export async function initDatabase() {
  const poolConfig = {
    host: DB_HOST,
    port: DB_PORT,
    user: DB_USER,
    password: DB_PASSWORD,
    database: DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    charset: 'utf8mb4',
  };

  pool = mysql.createPool(poolConfig);

  try {
    await pool.query('SELECT 1');
  } catch (err) {
    // On local dev, create the database if it doesn't exist yet.
    // On managed/shared hosts (like Hostinger), the DB already exists and CREATE DATABASE may be restricted.
    if (err.code === 'ER_BAD_DB_ERROR') {
      const bootstrapConn = await mysql.createConnection({
        host: DB_HOST,
        port: DB_PORT,
        user: DB_USER,
        password: DB_PASSWORD,
      });
      await bootstrapConn.query(
        `CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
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
      mobile VARCHAR(10) NOT NULL UNIQUE,
      address VARCHAR(300) NOT NULL,
      area VARCHAR(120) NOT NULL,
      taluka VARCHAR(120) NOT NULL,
      district VARCHAR(120) NOT NULL,
      state VARCHAR(80) NOT NULL DEFAULT 'Maharashtra',
      pin VARCHAR(6) NOT NULL,
      role ENUM('Member', 'Volunteer', 'Booth worker', 'Supporter') NOT NULL DEFAULT 'Member',
      photo LONGTEXT NOT NULL,
      consent BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_district (district),
      INDEX idx_taluka (taluka),
      INDEX idx_role (role),
      INDEX idx_created_at (created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  return pool;
}

export function getPool() {
  if (!pool) {
    throw new Error('Database pool not initialized. Call initDatabase() first.');
  }
  return pool;
}
