// Shipment routes. Every route here needs a login (see app.js).
// Admins can see and change everything. Drivers only see shipments assigned to them.
import { Router } from 'express';
import mongoose from 'mongoose';
import { Shipment, generateTrackingId } from '../models/Shipment.js';
import { User } from '../models/User.js';
import { requireRole } from '../middleware/auth.js';
import { emitShipmentChange } from '../socket.js';
import { httpError, requiredText, optionalText, paging, escapeRegex } from '../utils.js';
import {
  ALL_STATUSES, CANCELLED, nextStatus, canCancel, driverCanAdvance, isFinished,
} from '../statusFlow.js';

const router = Router();
const adminOnly = requireRole('admin');

// Drivers are limited to their own shipments. Admins have no limit.
function visibleTo(user) {
  return user.role === 'driver' ? { driver: user.id } : {};
}

// Loads one shipment the logged-in user is allowed to see, or throws 404.
// A driver asking for someone else's shipment also gets 404, so they cannot tell it exists.
async function findShipment(req) {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw httpError(404, 'Shipment not found');
  const shipment = await Shipment.findOne({ _id: id, ...visibleTo(req.user) }).populate('driver', 'name email');
  if (!shipment) throw httpError(404, 'Shipment not found');
  return shipment;
}

// GET /api/shipments?search=&status=&page=&limit= - paginated list, newest first.
router.get('/', async (req, res) => {
  const filter = visibleTo(req.user);

  const status = String(req.query.status || '');
  if (status) {
    if (!ALL_STATUSES.includes(status)) throw httpError(400, 'Unknown status filter');
    filter.status = status;
  }

  // Search matches part of the tracking ID or part of the customer name, ignoring case.
  const search = String(req.query.search || '').trim();
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ trackingId: pattern }, { customerName: pattern }];
  }

  const { page, limit, skip } = paging(req.query);
  const [items, total] = await Promise.all([
    Shipment.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).populate('driver', 'name email'),
    Shipment.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
});

// GET /api/shipments/stats - how many shipments are in each status (for the dashboard cards).
router.get('/stats', async (req, res) => {
  const filter = visibleTo(req.user);
  const counts = {};
  let total = 0;
  for (const status of ALL_STATUSES) {
    counts[status] = await Shipment.countDocuments({ ...filter, status });
    total += counts[status];
  }
  res.json({ total, counts });
});

// GET /api/shipments/:id - one shipment with its full history.
router.get('/:id', async (req, res) => {
  res.json(await findShipment(req));
});

// POST /api/shipments - create a shipment (admin only). It always starts as "Placed".
router.post('/', adminOnly, async (req, res) => {
  const b = req.body;
  const customerName = requiredText(b.customerName, 'Customer name', 80);
  const customerPhone = requiredText(b.customerPhone, 'Customer phone', 20);
  if (!/^[0-9+\- ]{7,20}$/.test(customerPhone)) {
    throw httpError(400, 'Customer phone must be 7 to 20 digits');
  }
  const pickupAddress = requiredText(b.pickupAddress, 'Pickup address', 200);
  const deliveryAddress = requiredText(b.deliveryAddress, 'Delivery address', 200);
  const itemDescription = requiredText(b.itemDescription, 'Item description', 200);
  const weightKg = Number(b.weightKg);
  if (!Number.isFinite(weightKg) || weightKg <= 0 || weightKg > 10000) {
    throw httpError(400, 'Weight must be a number above 0 and at most 10000 kg');
  }

  const shipment = await Shipment.create({
    trackingId: await generateTrackingId(),
    customerName, customerPhone, pickupAddress, deliveryAddress, itemDescription, weightKg,
    status: 'Placed',
    history: [{ status: 'Placed', note: 'Order received', by: req.user.name }],
  });
  emitShipmentChange(shipment);
  res.status(201).json(shipment);
});

// PATCH /api/shipments/:id/driver - assign or change the driver (admin only).
router.patch('/:id/driver', adminOnly, async (req, res) => {
  const shipment = await findShipment(req);
  if (isFinished(shipment.status)) {
    throw httpError(400, `Cannot change the driver of a ${shipment.status} shipment`);
  }

  const { driverId } = req.body;
  if (!mongoose.isValidObjectId(driverId)) throw httpError(400, 'Please choose a driver');
  const driver = await User.findOne({ _id: driverId, role: 'driver' });
  if (!driver) throw httpError(400, 'Driver not found');

  const previousDriverId = shipment.driver?._id;
  shipment.driver = driver._id;
  await shipment.save();
  await shipment.populate('driver', 'name email');

  emitShipmentChange(shipment, [previousDriverId]);
  res.json(shipment);
});

// Saves a status change and adds a line to the history, in one database operation.
// The filter includes the status we checked, so if two people click at the same moment
// only the first update goes through and the second gets a 409.
async function changeStatus(shipment, newStatus, req) {
  const entry = {
    status: newStatus,
    note: optionalText(req.body.note, 'Note', 200),
    location: optionalText(req.body.location, 'Location', 100),
    by: req.user.name,
    at: new Date(),
  };
  const updated = await Shipment.findOneAndUpdate(
    { _id: shipment._id, status: shipment.status },
    { $set: { status: newStatus }, $push: { history: entry } },
    { returnDocument: 'after' } // give back the shipment as it looks after the update
  ).populate('driver', 'name email');
  if (!updated) throw httpError(409, 'This shipment was just updated by someone else, please refresh');

  emitShipmentChange(updated);
  return updated;
}

// PATCH /api/shipments/:id/status - move the shipment to the next step.
// Body: { status, note?, location? }. "status" must be exactly the next step in the flow.
router.patch('/:id/status', async (req, res) => {
  const shipment = await findShipment(req);
  const wanted = String(req.body.status || '');
  const allowed = nextStatus(shipment.status);

  if (!allowed) throw httpError(400, `A ${shipment.status} shipment cannot be updated any further`);
  if (wanted !== allowed) {
    throw httpError(400, `Invalid status change. A ${shipment.status} shipment can only move to ${allowed}`);
  }
  // Drivers take over only after the admin has dispatched the shipment.
  if (req.user.role === 'driver' && !driverCanAdvance(shipment.status)) {
    throw httpError(403, 'Drivers can update a shipment only after it is dispatched');
  }
  if (wanted === 'Dispatched' && !shipment.driver) {
    throw httpError(400, 'Assign a driver before dispatching the shipment');
  }

  res.json(await changeStatus(shipment, wanted, req));
});

// POST /api/shipments/:id/cancel - cancel a shipment that has not been dispatched yet (admin only).
router.post('/:id/cancel', adminOnly, async (req, res) => {
  const shipment = await findShipment(req);
  if (!canCancel(shipment.status)) {
    throw httpError(400, `A ${shipment.status} shipment cannot be cancelled`);
  }
  res.json(await changeStatus(shipment, CANCELLED, req));
});

export default router;
