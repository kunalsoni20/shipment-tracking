import jwt from 'jsonwebtoken';

if (!process.env.JWT_SECRET && process.env.NODE_ENV === 'production') {
  throw new Error('JWT_SECRET must be set in production');
}
const SECRET = process.env.JWT_SECRET || 'dev-only-secret';

// Creates the login token. It carries the user's id, name and role.
export function signToken(user) {
  return jwt.sign({ id: user.id, name: user.name, role: user.role }, SECRET, { expiresIn: '8h' });
}

// Returns the user stored inside a token, or null if the token is missing, fake or expired.
export function verifyToken(token) {
  try {
    return jwt.verify(token, SECRET);
  } catch {
    return null;
  }
}

// Checks the "Authorization: Bearer <token>" header and puts the user on req.user.
export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Please log in' });
  const user = verifyToken(token);
  if (!user) return res.status(401).json({ error: 'Session expired, please log in again' });
  req.user = user;
  next();
}

// Role-based access: requireRole('admin') lets only admins through.
export function requireRole(...roles) {
  return (req, res, next) => {
    if (roles.includes(req.user.role)) return next();
    res.status(403).json({ error: 'You do not have permission to do this' });
  };
}
