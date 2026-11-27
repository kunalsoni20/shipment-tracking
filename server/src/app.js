// Builds the Express app (routes + error handling). Kept separate from index.js
// so tests can use the app without starting the real server.
import express from 'express';
import cors from 'cors';
import { requireAuth, requireRole } from './middleware/auth.js';
import authRoutes from './routes/auth.js';
import trackRoutes from './routes/track.js';
import shipmentRoutes from './routes/shipments.js';
import userRoutes from './routes/users.js';
import aiRoutes from './routes/ai.js';

export function createApp() {
  const app = express();
  // Hosts such as Render put a proxy in front of the app. Trusting it lets the login
  // attempt limit see the visitor's real address instead of the proxy's address.
  if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);
  // In production set CLIENT_URL to the frontend address so only it can call the API.
  // A slash at the end is removed, because browsers send the address without one.
  app.use(cors({ origin: process.env.CLIENT_URL ? process.env.CLIENT_URL.replace(/\/+$/, '') : true }));
  app.use(express.json({ limit: '100kb' }));
  // Express leaves req.body empty when no JSON is sent. Use {} so routes can read fields safely.
  app.use((req, res, next) => {
    if (!req.body) req.body = {};
    next();
  });

  // Public routes (no login needed).
  app.get('/api/health', (req, res) => res.json({ ok: true }));
  app.use('/api/auth', authRoutes);
  app.use('/api/track', trackRoutes);

  // Everything below needs a valid login token.
  app.use('/api/shipments', requireAuth, shipmentRoutes);
  app.use('/api/users', requireAuth, requireRole('admin'), userRoutes);
  app.use('/api/ai', requireAuth, aiRoutes); // the assistant, for admins and drivers

  app.use((req, res) => res.status(404).json({ error: 'Route not found' }));

  // Central error handler: every thrown error ends up here and becomes a JSON response.
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err.status && err.status < 500) return res.status(err.status).json({ error: err.message });
    // Mongoose / MongoDB errors
    if (err.name === 'ValidationError' || err.name === 'CastError') {
      return res.status(400).json({ error: 'Invalid value' });
    }
    if (err.code === 11000) return res.status(409).json({ error: 'A record with this value already exists' });
    console.error(err);
    res.status(500).json({ error: 'Something went wrong on the server' });
  });

  return app;
}
