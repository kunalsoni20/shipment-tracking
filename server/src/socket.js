// Live updates with Socket.IO.
// Browsers keep one open connection to the server. When a shipment changes,
// the server pushes a small message to the browsers that care about it.
//
// Rooms used:
//   "track:<trackingId>"  anyone watching that shipment on the public tracking page
//   "admins"              every logged-in admin
//   "driver:<userId>"     one logged-in driver
import { Server } from 'socket.io';
import { verifyToken } from './middleware/auth.js';
import { toPublic } from './models/Shipment.js';

let io = null;

export function initSocket(httpServer) {
  // A slash at the end of CLIENT_URL is removed, because browsers send the address without one.
  const origin = process.env.CLIENT_URL ? process.env.CLIENT_URL.replace(/\/+$/, '') : true;
  io = new Server(httpServer, { cors: { origin } });

  io.on('connection', (socket) => {
    // Logged-in users send their token when connecting. Visitors send nothing.
    const user = verifyToken(socket.handshake.auth?.token);
    if (user?.role === 'admin') socket.join('admins');
    if (user?.role === 'driver') socket.join(`driver:${user.id}`);

    // The public tracking page asks to follow one tracking ID.
    socket.on('track:join', (trackingId) => {
      if (typeof trackingId === 'string' && trackingId.length <= 20) {
        socket.join(`track:${trackingId.toUpperCase()}`);
      }
    });
    socket.on('track:leave', (trackingId) => {
      if (typeof trackingId === 'string') socket.leave(`track:${trackingId.toUpperCase()}`);
    });
  });

  return io;
}

// Called by the routes after every change to a shipment.
// "shipment.driver" must be populated (or null). extraDriverIds is used when the driver
// was changed, so the previous driver's list refreshes too.
export function emitShipmentChange(shipment, extraDriverIds = []) {
  if (!io) return; // sockets are not running

  // The tracking page gets the public view only (no phone number).
  io.to(`track:${shipment.trackingId}`).emit('tracking:update', toPublic(shipment));

  // Admins and drivers just get a "something changed" message and then reload their list.
  const summary = { trackingId: shipment.trackingId, status: shipment.status };
  io.to('admins').emit('shipments:changed', summary);

  const driverIds = [shipment.driver?._id, ...extraDriverIds].filter(Boolean);
  for (const id of driverIds) io.to(`driver:${id}`).emit('shipments:changed', summary);
}
