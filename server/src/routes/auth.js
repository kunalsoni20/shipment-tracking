import { Router } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { User, safeUser } from '../models/User.js';
import { requireAuth, signToken } from '../middleware/auth.js';
import { httpError, requiredText } from '../utils.js';

const router = Router();

// Slows down password guessing: after too many FAILED attempts from one address,
// login and register are blocked for 15 minutes. Successful logins are not counted.
const attemptLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.LOGIN_ATTEMPT_LIMIT) || 20,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many attempts. Please try again in a few minutes.' }, // sent with status 429
});

// POST /api/auth/register - public sign-up. New accounts are always drivers.
router.post('/register', attemptLimit, async (req, res) => {
  const name = requiredText(req.body.name, 'Name', 80);
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  if (!/^\S+@\S+\.\S+$/.test(email)) throw httpError(400, 'A valid email is required');
  if (password.length < 6) throw httpError(400, 'Password must be at least 6 characters');

  if (await User.exists({ email })) throw httpError(409, 'An account with this email already exists');

  // Never store the real password. bcrypt turns it into a one-way hash.
  const passwordHash = await bcrypt.hash(password, 10);
  const user = safeUser(await User.create({ name, email, passwordHash, role: 'driver' }));
  res.status(201).json({ token: signToken(user), user });
});

// POST /api/auth/login
router.post('/login', attemptLimit, async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const found = await User.findOne({ email });
  // Same message for wrong email and wrong password, so attackers cannot learn which emails exist.
  if (!found || !(await bcrypt.compare(password, found.passwordHash))) {
    throw httpError(401, 'Wrong email or password');
  }
  const user = safeUser(found);
  res.json({ token: signToken(user), user });
});

// GET /api/auth/me - who is logged in (reads the user fresh from the database).
router.get('/me', requireAuth, async (req, res) => {
  const found = await User.findById(req.user.id);
  if (!found) throw httpError(401, 'Account no longer exists');
  res.json(safeUser(found));
});

export default router;
