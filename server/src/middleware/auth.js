// Admin login disabled: allow direct access to admin endpoints
export function requireAdmin(_req, _res, next) {
  next();
}
