// Starting point of the server: connect to the database, add demo data, start listening.
import 'dotenv/config';
import http from 'node:http';
import { connectDb, closeDb } from './db.js';
import { seedIfEmpty } from './seed.js';

// Imported after dotenv so the modules see the .env values.
const { createApp } = await import('./app.js');
const { initSocket } = await import('./socket.js');

const PORT = process.env.PORT || 5001;

await connectDb();
await seedIfEmpty();

// Express handles normal HTTP requests. Socket.IO shares the same server for live updates.
const server = http.createServer(createApp());
const io = initSocket(server);
server.listen(PORT, () => console.log(`Shipment Tracking API running on http://localhost:${PORT}`));

// Close everything cleanly when the server is stopped (Ctrl+C), so no data is lost.
async function shutdown() {
  console.log('Shutting down...');
  await io.close(); // also closes the HTTP server
  await closeDb();
  process.exit(0);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
