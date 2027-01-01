import crypto from 'crypto';
import jwt from 'jsonwebtoken';

// Values published in this repository at some point. Never accept them as real credentials.
const PUBLIC_VALUES = new Set([
  'admin123',
  'change-this-password',
  'change-this-secret',
  'swaraj-saarthi-super-secret-jwt-key-2026',
]);

function readAdminConfig() {
  const username = process.env.ADMIN_USERNAME || 'admin';
  const password = process.env.ADMIN_PASSWORD || '';
  const secret = process.env.JWT_SECRET || '';
  if (!password || !secret || PUBLIC_VALUES.has(password) || PUBLIC_VALUES.has(secret)) {
    return null;
  }
  return { username, password, secret };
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

export function adminLogin(req, res) {
  const config = readAdminConfig();
  if (!config) {
    console.error('Admin login is off: set a private ADMIN_PASSWORD and JWT_SECRET in the server environment.');
    return res.status(503).json({ error: 'Admin login is not configured on the server.' });
  }

  const previous = activeFailures(req.ip);
  if (previous && previous.count >= MAX_FAILURES) {
    return res.status(429).json({ error: 'Too many failed attempts. Please try again after 15 minutes.' });
  }

  const { username, password } = req.body || {};
  const userOk = safeEqual(username ?? '', config.username);
  const passOk = safeEqual(password ?? '', config.password);
  if (!userOk || !passOk) {
    failures.set(req.ip, {
      count: (previous?.count || 0) + 1,
      expires: previous?.expires || Date.now() + WINDOW_MS,
    });
    return res.status(401).json({ error: 'Invalid admin username or password.' });
  }

  failures.delete(req.ip);
  const token = jwt.sign({ username: config.username, role: 'admin' }, config.secret, { expiresIn: '12h' });
  return res.json({ token, username: config.username });
}

export function requireAdmin(req, res, next) {
  const config = readAdminConfig();
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!config || !token) {
    return res.status(401).json({ error: 'Authentication required.' });
  }

  try {
    const payload = jwt.verify(token, config.secret, { algorithms: ['HS256'] });
    if (payload.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden.' });
    }
    req.admin = payload;
  } catch {
    return res.status(401).json({ error: 'Invalid or expired session. Please sign in again.' });
  }
  return next();
}
