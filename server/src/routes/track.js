import { Router } from 'express';
import { Shipment, toPublic } from '../models/Shipment.js';
import { httpError } from '../utils.js';

const router = Router();

// GET /api/track/:trackingId - public, no login needed.
// Returns only the public view of the shipment (the customer phone is never sent).
router.get('/:trackingId', async (req, res) => {
  const trackingId = req.params.trackingId.trim().toUpperCase();
  const shipment = await Shipment.findOne({ trackingId }).populate('driver', 'name');
  if (!shipment) throw httpError(404, 'No shipment found with this tracking ID');
  res.json(toPublic(shipment));
});

export default router;
