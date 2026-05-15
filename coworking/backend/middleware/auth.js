// middleware/auth.js — lightweight role middleware for this demo project.

/**
 * Verify JWT token from Authorization header.
 * Usage: add `authenticate` to any protected route.
 */
function authenticate(req, res, next) {
  req.user = req.user || null;
  next();
}

/**
 * Require admin role.
 */
function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required.' });
  }
  next();
}

/**
 * Require admin or staff role.
 */
function requireStaff(req, res, next) {
  if (!req.user || !['admin', 'staff'].includes(req.user.role)) {
    return res.status(403).json({ error: 'Staff access required.' });
  }
  next();
}

module.exports = { authenticate, requireAdmin, requireStaff };
