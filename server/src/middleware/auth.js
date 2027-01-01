import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { getPool } from '../db.js';

// Values published in this repository at some point. Never accept them as real credentials.
const PUBLIC_VALUES = new Set([
  'admin123',
  'change-this-password',
]);

// First admin password, as a one-way hash. The password itself is not in this repository.
const FIRST_PASSWORD_HASH =
  'scrypt:c1731fb0188a8234fb671d45ea20159e:8bb317b2286bea64181622e812ee59b4b75cbf310765088b4f27eab7ac2ca24e';

let stored = null;

// Keeps the session secret and the password hash in the database, so the host needs
// no settings besides the database connection. Existing values are never replaced.
export async function loadAdminSettings(pool) {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS admin_settings (
      name VARCHAR(40) PRIMARY KEY,
      value VARCHAR(255) NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
  await pool.query('INSERT IGNORE INTO admin_settings (name, value) VALUES (?, ?), (?, ?)', [
    'session_secret',
    crypto.randomBytes(48).toString('hex'),
    'password_hash',
    FIRST_PASSWORD_HASH,
  ]);
  const [rows] = await pool.query('SELECT name, value FROM admin_settings');
  const values = Object.fromEntries(rows.map((row) => [row.name, row.value]));
  stored = { secret: values.session_secret, passwordHash: values.password_hash };

  if (PUBLIC_VALUES.has(process.env.ADMIN_PASSWORD)) {
    console.warn('ADMIN_PASSWORD is a publicly known value and is ignored. The password saved in the database is used.');
  }
}

// A password changed in the admin panel comes first, then a private ADMIN_PASSWORD,
// then the first password.
function passwordMatches(password) {
  const fromEnv = process.env.ADMIN_PASSWORD;
  const changedInPanel = stored.passwordHash !== FIRST_PASSWORD_HASH;
  if (!changedInPanel && fromEnv && !PUBLIC_VALUES.has(fromEnv)) return safeEqual(password, fromEnv);

  const [, salt, expected] = stored.passwordHash.split(':');
  const actual = crypto.scryptSync(String(password), Buffer.from(salt, 'hex'), 32);
  return crypto.timingSafeEqual(actual, Buffer.from(expected, 'hex'));
}

function safeEqual(a, b) {
  const hash = (value) => crypto.createHash('sha256').update(String(value)).digest();
  return crypto.timingSafeEqual(hash(a), hash(b));
}

const MAX_FAILURES = 10;
const WINDOW_MS = 15 * 60 * 1000;
const failures = new Map();

function activeFailures(ip) {
  const entry = failures.get(ip);
  if (entry && entry.expires <= Date.now()) {
    failures.delete(ip);
    return null;
  }
  return entry || null;
}

function tooManyFailures(ip) {
  return (activeFailures(ip)?.count || 0) >= MAX_FAILURES;
}

function recordFailure(ip) {
  const previous = activeFailures(ip);
  failures.set(ip, {
    count: (previous?.count || 0) + 1,
    expires: previous?.expires || Date.now() + WINDOW_MS,
  });
}

const TOO_MANY = 'Too many failed attempts. Please try again after 15 minutes.';
const MIN_PASSWORD = 10;
const MAX_PASSWORD = 128;

function signToken() {
  return jwt.sign({ username: process.env.ADMIN_USERNAME || 'admin', role: 'admin' }, stored.secret, { expiresIn: '12h' });
}

export function adminLogin(req, res) {
  const adminUsername = process.env.ADMIN_USERNAME || 'admin';
  if (tooManyFailures(req.ip)) return res.status(429).json({ error: TOO_MANY });

  const { username, password } = req.body || {};
  const userOk = safeEqual(username ?? '', adminUsername);
  const passOk = passwordMatches(password ?? '');
  if (!userOk || !passOk) {
    recordFailure(req.ip);
    return res.status(401).json({ error: 'Invalid admin username or password.' });
  }

  failures.delete(req.ip);
  return res.json({ token: signToken(), username: adminUsername });
}

// Saves a new password and a new session secret, which signs out every other device.
// Errors use 400, because 401 makes the admin page sign out.
export async function changeAdminPassword(req, res) {
  const fail = (status, code, error) => res.status(status).json({ code, error });
  const { current_password: current, new_password: next } = req.body || {};
  if (tooManyFailures(req.ip)) return fail(429, 'locked', TOO_MANY);
  if (typeof current !== 'string' || !passwordMatches(current)) {
    recordFailure(req.ip);
    return fail(400, 'current', 'The current password is wrong.');
  }
  if (typeof next !== 'string' || next.length < MIN_PASSWORD || next.length > MAX_PASSWORD) {
    return fail(400, 'length', `Use ${MIN_PASSWORD} to ${MAX_PASSWORD} characters for the new password.`);
  }
  if (PUBLIC_VALUES.has(next)) return fail(400, 'public', 'This password is publicly known. Choose another one.');
  if (next === current) return fail(400, 'same', 'The new password is the same as the current one.');

  const salt = crypto.randomBytes(16);
  const passwordHash = `scrypt:${salt.toString('hex')}:${crypto.scryptSync(next, salt, 32).toString('hex')}`;
  const secret = crypto.randomBytes(48).toString('hex');
  try {
    await getPool().query(
      `INSERT INTO admin_settings (name, value) VALUES ('password_hash', ?), ('session_secret', ?)
       ON DUPLICATE KEY UPDATE value = VALUES(value)`,
      [passwordHash, secret]
    );
  } catch (err) {
    console.error('Saving the admin password failed:', err.message);
    return fail(500, 'save', 'The password could not be saved. Please try again.');
  }
  stored = { secret, passwordHash };
  failures.delete(req.ip);
  return res.json({ token: signToken() });
}

export function requireAdmin(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) {
    return res.status(401).json({ error: 'Authentication required.' });
  }

  try {
    const payload = jwt.verify(token, stored.secret, { algorithms: ['HS256'] });
    if (payload.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden.' });
    }
    req.admin = payload;
  } catch {
    return res.status(401).json({ error: 'Invalid or expired session. Please sign in again.' });
  }
  return next();
}
