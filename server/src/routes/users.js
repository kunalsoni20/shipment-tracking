import { Router } from 'express';
import { User } from '../models/User.js';

const router = Router();

// GET /api/users/drivers - list of drivers, used by the "assign driver" dropdown (admin only).
router.get('/drivers', async (req, res) => {
  const drivers = await User.find({ role: 'driver' }).sort('name').select('name email');
  res.json(drivers);
});

export default router;
