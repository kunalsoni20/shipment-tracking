import mongoose from 'mongoose';
import { randomInt } from 'node:crypto';
import { ALL_STATUSES } from '../statusFlow.js';

// One line in the shipment timeline. A new entry is added on every status change.
const historySchema = new mongoose.Schema(
  {
    status: { type: String, enum: ALL_STATUSES, required: true },
    note: { type: String, default: '' },
    location: { type: String, default: '' },
    by: { type: String, default: '' }, // name of the user who made the change
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const shipmentSchema = new mongoose.Schema(
  {
    trackingId: { type: String, required: true, unique: true },
    customerName: { type: String, required: true, trim: true },
    customerPhone: { type: String, required: true, trim: true },
    pickupAddress: { type: String, required: true, trim: true },
    deliveryAddress: { type: String, required: true, trim: true },
    itemDescription: { type: String, required: true, trim: true },
    weightKg: { type: Number, required: true, min: 0.01 },
    status: { type: String, enum: ALL_STATUSES, default: 'Placed', index: true },
    driver: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    history: [historySchema],
  },
  { timestamps: true } // adds createdAt and updatedAt automatically
);

export const Shipment = mongoose.model('Shipment', shipmentSchema);

// Letters and digits that are easy to read aloud (no 0/O or 1/I, which look alike).
const ID_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

// Makes a tracking ID like "SHP-K7Q2M9XA" and checks that it is not already used.
export async function generateTrackingId() {
  for (let attempt = 0; attempt < 5; attempt++) {
    let id = 'SHP-';
    for (let i = 0; i < 8; i++) id += ID_CHARS[randomInt(ID_CHARS.length)];
    if (!(await Shipment.exists({ trackingId: id }))) return id;
  }
  throw new Error('Could not generate a unique tracking ID');
}

// The view of a shipment that anyone with the tracking ID may see.
// The customer phone number is left out on purpose.
// Expects shipment.driver to be populated (or null).
export function toPublic(shipment) {
  return {
    trackingId: shipment.trackingId,
    status: shipment.status,
    customerName: shipment.customerName,
    itemDescription: shipment.itemDescription,
    pickupAddress: shipment.pickupAddress,
    deliveryAddress: shipment.deliveryAddress,
    driverName: shipment.driver?.name || null,
    history: shipment.history,
    createdAt: shipment.createdAt,
    updatedAt: shipment.updatedAt,
  };
}
