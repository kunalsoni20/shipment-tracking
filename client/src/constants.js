// The same status steps as the server (server/src/statusFlow.js).
// The server is the one that enforces the rules. The client only uses this to draw the screen.
export const STATUS_FLOW = ['Placed', 'Packed', 'Dispatched', 'Out for Delivery', 'Delivered'];
export const ALL_STATUSES = [...STATUS_FLOW, 'Cancelled'];

// The step that comes after the given status, or null when there is none.
export function nextStatus(current) {
  const index = STATUS_FLOW.indexOf(current);
  if (index === -1 || index === STATUS_FLOW.length - 1) return null;
  return STATUS_FLOW[index + 1];
}

// "27 Nov 2026, 10:15 am"
export function formatDateTime(value) {
  return new Date(value).toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit',
  });
}
