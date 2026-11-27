// The shipment status rules live in this one file, so they are easy to find and explain.

// A shipment moves through these steps in order, one step at a time.
export const STATUS_FLOW = ['Placed', 'Packed', 'Dispatched', 'Out for Delivery', 'Delivered'];

// Cancelled is not part of the normal flow. Only an admin can set it.
export const CANCELLED = 'Cancelled';

export const ALL_STATUSES = [...STATUS_FLOW, CANCELLED];

// Returns the status that comes after the given one, or null if there is none
// (a Delivered or Cancelled shipment is finished and cannot move any further).
export function nextStatus(current) {
  const index = STATUS_FLOW.indexOf(current);
  if (index === -1 || index === STATUS_FLOW.length - 1) return null;
  return STATUS_FLOW[index + 1];
}

// A shipment can be cancelled only while it is still in the warehouse (Placed or Packed).
export function canCancel(current) {
  return current === 'Placed' || current === 'Packed';
}

// Drivers take over once the shipment has left the warehouse.
export function driverCanAdvance(current) {
  return current === 'Dispatched' || current === 'Out for Delivery';
}

// A finished shipment (Delivered or Cancelled) cannot be changed any more.
export function isFinished(current) {
  return current === 'Delivered' || current === CANCELLED;
}
