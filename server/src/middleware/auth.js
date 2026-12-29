// Admin access locked: reject all requests including any previously issued tokens
export function requireAdmin(_req, res, _next) {
  return res.status(403).json({ error: 'Admin access is currently disabled.' });
}
