// API tests. Run with: npm test
// They use a throwaway in-memory MongoDB, so they never touch real data.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { io as connectSocket } from 'socket.io-client';

process.env.MONGO_IN_MEMORY = '1';
process.env.LOGIN_ATTEMPT_LIMIT = '8'; // small limit so the last test can reach it quickly
delete process.env.ANTHROPIC_API_KEY; // the tests check the built-in assistant, never a paid AI service
delete process.env.MONGODB_URI;

const { connectDb, closeDb } = await import('../src/db.js');
const { seedIfEmpty, DEMO_PASSWORD } = await import('../src/seed.js');
const { createApp } = await import('../src/app.js');
const { initSocket } = await import('../src/socket.js');
const { Shipment } = await import('../src/models/Shipment.js');
const { User } = await import('../src/models/User.js');

let server;
let io;
let base;
const tokens = {};

// Small helper to call the API and get back the status code and the JSON body.
async function call(path, { method = 'GET', body, token } = {}) {
  const res = await fetch(`${base}/api${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, data: await res.json() };
}

const NEW_SHIPMENT = {
  customerName: 'Test Customer',
  customerPhone: '98765 43210',
  pickupAddress: 'Test Warehouse, Vadodara',
  deliveryAddress: '1 Test Street, Surat',
  itemDescription: 'Test parcel',
  weightKg: 2.5,
};

// Creates a fresh shipment as admin, so each test works on its own data.
async function createShipment(extra = {}) {
  const res = await call('/shipments', { method: 'POST', token: tokens.admin, body: { ...NEW_SHIPMENT, ...extra } });
  assert.equal(res.status, 201);
  return res.data;
}

async function getDriverId(email) {
  const res = await call('/users/drivers', { token: tokens.admin });
  return res.data.find((d) => d.email === email)._id;
}

function setStatus(id, status, token, extra = {}) {
  return call(`/shipments/${id}/status`, { method: 'PATCH', token, body: { status, ...extra } });
}

before(async () => {
  await connectDb();
  await seedIfEmpty();
  server = http.createServer(createApp());
  io = initSocket(server);
  await new Promise((resolve) => server.listen(0, resolve)); // port 0 = any free port
  base = `http://localhost:${server.address().port}`;
  for (const name of ['admin', 'driver1', 'driver2']) {
    const res = await call('/auth/login', { method: 'POST', body: { email: `${name}@track.test`, password: DEMO_PASSWORD } });
    tokens[name] = res.data.token;
  }
});

after(async () => {
  if (io) await io.close(); // also closes the HTTP server
  await closeDb();
});

test('login fails with a wrong password', async () => {
  const res = await call('/auth/login', { method: 'POST', body: { email: 'admin@track.test', password: 'wrong' } });
  assert.equal(res.status, 401);
  assert.equal(res.data.error, 'Wrong email or password');
});

test('routes need a login token', async () => {
  assert.equal((await call('/shipments')).status, 401);
  assert.equal((await call('/shipments', { token: 'not-a-real-token' })).status, 401);
  assert.equal((await call('/users/drivers')).status, 401);
});

test('admin list supports pagination, search and status filter', async () => {
  const page1 = await call('/shipments?limit=4', { token: tokens.admin });
  assert.equal(page1.status, 200);
  assert.equal(page1.data.items.length, 4);
  assert.equal(page1.data.total, 10);
  assert.equal(page1.data.pages, 3);

  const page3 = await call('/shipments?limit=4&page=3', { token: tokens.admin });
  assert.equal(page3.data.items.length, 2);

  const byName = await call('/shipments?search=mehul', { token: tokens.admin });
  assert.equal(byName.data.total, 1);
  assert.equal(byName.data.items[0].customerName, 'Mehul Shah');

  const byTrackingId = await call('/shipments?search=shp-srt9', { token: tokens.admin });
  assert.equal(byTrackingId.data.total, 1);
  assert.equal(byTrackingId.data.items[0].trackingId, 'SHP-SRT9M2XA');

  const delivered = await call('/shipments?status=Delivered', { token: tokens.admin });
  assert.equal(delivered.data.total, 2);
  assert.ok(delivered.data.items.every((s) => s.status === 'Delivered'));

  assert.equal((await call('/shipments?status=Lost', { token: tokens.admin })).status, 400);
});

test('dashboard stats count shipments per status', async () => {
  const res = await call('/shipments/stats', { token: tokens.admin });
  assert.equal(res.status, 200);
  assert.equal(res.data.total, 10);
  assert.equal(res.data.counts.Placed, 2);
  assert.equal(res.data.counts.Cancelled, 1);
});

test('register creates a driver account and rejects duplicates and bad input', async () => {
  const body = { name: 'New Driver', email: 'new.driver@track.test', password: 'secret1' };
  const created = await call('/auth/register', { method: 'POST', body });
  assert.equal(created.status, 201);
  assert.equal(created.data.user.role, 'driver');

  assert.equal((await call('/auth/register', { method: 'POST', body })).status, 409);
  assert.equal((await call('/auth/register', { method: 'POST', body: { ...body, email: 'not-an-email' } })).status, 400);
  assert.equal((await call('/auth/register', { method: 'POST', body: { ...body, email: 'x@track.test', password: '123' } })).status, 400);
});

test('driver sees only their own shipments and cannot create shipments', async () => {
  const mine = await call('/shipments?limit=50', { token: tokens.driver1 });
  assert.equal(mine.status, 200);
  assert.equal(mine.data.total, 4);
  assert.ok(mine.data.items.every((s) => s.driver.email === 'driver1@track.test'));

  // A shipment that belongs to driver2 looks like it does not exist for driver1.
  const others = await call('/shipments?search=SHP-JMN8R4YE', { token: tokens.admin });
  const otherId = others.data.items[0]._id;
  assert.equal((await call(`/shipments/${otherId}`, { token: tokens.driver1 })).status, 404);
  assert.equal((await setStatus(otherId, 'Out for Delivery', tokens.driver1)).status, 404);
  assert.equal((await call(`/shipments/${otherId}`, { token: tokens.driver2 })).status, 200);

  assert.equal((await call('/shipments', { method: 'POST', token: tokens.driver1, body: NEW_SHIPMENT })).status, 403);
  assert.equal((await call('/users/drivers', { token: tokens.driver1 })).status, 403);
});

test('creating a shipment validates input and generates a tracking ID', async () => {
  const missing = await call('/shipments', { method: 'POST', token: tokens.admin, body: { ...NEW_SHIPMENT, customerName: ' ' } });
  assert.equal(missing.status, 400);
  assert.equal(missing.data.error, 'Customer name is required');

  const badWeight = await call('/shipments', { method: 'POST', token: tokens.admin, body: { ...NEW_SHIPMENT, weightKg: -1 } });
  assert.equal(badWeight.status, 400);

  const shipment = await createShipment();
  assert.match(shipment.trackingId, /^SHP-[A-Z0-9]{8}$/);
  assert.equal(shipment.status, 'Placed');
  assert.equal(shipment.history.length, 1);
  assert.equal(shipment.history[0].by, 'Asha Patel');
});

test('status moves one step at a time and every change is added to the history', async () => {
  const shipment = await createShipment();
  const id = shipment._id;
  const driver1Id = await getDriverId('driver1@track.test');

  // Skipping a step, repeating the current step or sending rubbish is rejected.
  assert.equal((await setStatus(id, 'Dispatched', tokens.admin)).status, 400);
  assert.equal((await setStatus(id, 'Placed', tokens.admin)).status, 400);
  assert.equal((await setStatus(id, 'Flying', tokens.admin)).status, 400);
  assert.equal((await setStatus(id, 'Cancelled', tokens.admin)).status, 400); // cancel has its own route

  assert.equal((await setStatus(id, 'Packed', tokens.admin)).status, 200);

  // Cannot dispatch without a driver.
  assert.equal((await setStatus(id, 'Dispatched', tokens.admin)).status, 400);
  assert.equal((await call(`/shipments/${id}/driver`, { method: 'PATCH', token: tokens.admin, body: { driverId: 'nope' } })).status, 400);
  const assigned = await call(`/shipments/${id}/driver`, { method: 'PATCH', token: tokens.admin, body: { driverId: driver1Id } });
  assert.equal(assigned.status, 200);
  assert.equal(assigned.data.driver.name, 'Ravi Solanki');

  // The driver cannot do warehouse steps.
  assert.equal((await setStatus(id, 'Dispatched', tokens.driver1)).status, 403);
  assert.equal((await setStatus(id, 'Dispatched', tokens.admin)).status, 200);

  // From here the assigned driver takes over. Other drivers cannot touch it.
  assert.equal((await setStatus(id, 'Out for Delivery', tokens.driver2)).status, 404);
  assert.equal((await setStatus(id, 'Delivered', tokens.driver1)).status, 400); // skipping a step
  const out = await setStatus(id, 'Out for Delivery', tokens.driver1, { note: 'Leaving hub', location: 'Surat hub' });
  assert.equal(out.status, 200);
  const delivered = await setStatus(id, 'Delivered', tokens.driver1, { note: 'Handed to customer' });
  assert.equal(delivered.status, 200);

  // Nothing comes after Delivered, and a delivered shipment cannot be cancelled.
  assert.equal((await setStatus(id, 'Delivered', tokens.admin)).status, 400);
  assert.equal((await call(`/shipments/${id}/cancel`, { method: 'POST', token: tokens.admin })).status, 400);

  const history = delivered.data.history;
  assert.deepEqual(history.map((h) => h.status), ['Placed', 'Packed', 'Dispatched', 'Out for Delivery', 'Delivered']);
  assert.equal(history[3].by, 'Ravi Solanki');
  assert.equal(history[3].note, 'Leaving hub');
  assert.equal(history[3].location, 'Surat hub');
});

test('only an admin can cancel, and only before the shipment is dispatched', async () => {
  const driver1Id = await getDriverId('driver1@track.test');

  // Placed -> Cancelled works and is written to the history.
  const first = await createShipment();
  const cancelled = await call(`/shipments/${first._id}/cancel`, { method: 'POST', token: tokens.admin, body: { note: 'Customer changed mind' } });
  assert.equal(cancelled.status, 200);
  assert.equal(cancelled.data.status, 'Cancelled');
  assert.equal(cancelled.data.history.at(-1).note, 'Customer changed mind');
  // A cancelled shipment is finished.
  assert.equal((await setStatus(first._id, 'Packed', tokens.admin)).status, 400);
  assert.equal((await call(`/shipments/${first._id}/cancel`, { method: 'POST', token: tokens.admin })).status, 400);

  // Once dispatched it can no longer be cancelled. Drivers can never cancel.
  const second = await createShipment();
  await call(`/shipments/${second._id}/driver`, { method: 'PATCH', token: tokens.admin, body: { driverId: driver1Id } });
  assert.equal((await call(`/shipments/${second._id}/cancel`, { method: 'POST', token: tokens.driver1 })).status, 403);
  await setStatus(second._id, 'Packed', tokens.admin);
  await setStatus(second._id, 'Dispatched', tokens.admin);
  const tooLate = await call(`/shipments/${second._id}/cancel`, { method: 'POST', token: tokens.admin });
  assert.equal(tooLate.status, 400);
  assert.equal(tooLate.data.error, 'A Dispatched shipment cannot be cancelled');
});

test('public tracking works without login and hides the customer phone', async () => {
  const res = await call('/track/shp-gnr7f3ub'); // lower case on purpose
  assert.equal(res.status, 200);
  assert.equal(res.data.trackingId, 'SHP-GNR7F3UB');
  assert.equal(res.data.status, 'Out for Delivery');
  assert.equal(res.data.driverName, 'Ravi Solanki');
  assert.equal(res.data.history.length, 4);
  assert.equal('customerPhone' in res.data, false);
  assert.equal(JSON.stringify(res.data).includes('98250'), false);

  const missing = await call('/track/SHP-NOTFOUND');
  assert.equal(missing.status, 404);
  assert.equal(missing.data.error, 'No shipment found with this tracking ID');
});

test('unknown routes and bad ids return JSON errors', async () => {
  assert.equal((await call('/nothing-here')).status, 404);
  assert.equal((await call('/shipments/not-an-id', { token: tokens.admin })).status, 404);
});

// ---------- Assistant (built-in mode, no API key) ----------
const ask = (token, question) => call('/ai/ask', { method: 'POST', token, body: { question } });

test('assistant works without an API key and answers admin questions from the data', async () => {
  const status = await call('/ai/status', { token: tokens.admin });
  assert.deepEqual(status.data, { enabled: true, mode: 'builtin' });

  const summary = await ask(tokens.admin, 'Give me a summary');
  assert.equal(summary.status, 200);
  assert.equal(summary.data.source, 'builtin');
  assert.match(summary.data.answer, /Out for Delivery: [0-9]+/);

  // Seed data: SHP-GNR7F3UB is out for delivery with Ravi Solanki.
  const where = await ask(tokens.admin, 'Where is SHP-GNR7F3UB?');
  assert.match(where.data.answer, /SHP-GNR7F3UB: Out for Delivery/);
  assert.match(where.data.answer, /Ravi Solanki/);
  assert.match((await ask(tokens.admin, 'what is out for delivery?')).data.answer, /SHP-GNR7F3UB/);
  assert.match((await ask(tokens.admin, 'Where is SHP-NOPE1234?')).data.answer, /No shipment with tracking ID/);

  // A brand new shipment has no driver; it is also not delayed (it was updated just now).
  const fresh = await createShipment({ customerName: 'Zubin Unassigned' });
  const unassigned = await ask(tokens.admin, 'Which shipments have no driver?');
  assert.match(unassigned.data.answer, new RegExp(fresh.trackingId));
  assert.doesNotMatch((await ask(tokens.admin, 'Which shipments are delayed?')).data.answer, new RegExp(fresh.trackingId));
  assert.match((await ask(tokens.admin, 'show shipments for zubin')).data.answer, new RegExp(fresh.trackingId));

  assert.match((await ask(tokens.admin, 'Which driver has the most active deliveries?')).data.answer, /active, [0-9]+ in total/);
  assert.match((await ask(tokens.admin, 'show shipments for Ravi')).data.answer, /Ravi Solanki has/);
  assert.match((await ask(tokens.admin, 'what was delivered this week?')).data.answer, /delivered/i);
  assert.match((await ask(tokens.admin, 'which shipments were cancelled?')).data.answer, /cancelled|No shipment/i);
  assert.match((await ask(tokens.admin, 'what is the weather today?')).data.answer, /did not understand/);
});

test('assistant never shows a driver the shipments of another driver, and validates input', async () => {
  const driver2Summary = await ask(tokens.driver2, 'Give me a summary');
  assert.match(driver2Summary.data.answer, /assigned to you/);

  // SHP-GNR7F3UB belongs to Ravi (driver1). Imran (driver2) must not be able to look it up.
  const other = await ask(tokens.driver2, 'Where is SHP-GNR7F3UB?');
  assert.match(other.data.answer, /among your shipments/);
  assert.doesNotMatch(other.data.answer, /Nisha|Gandhinagar/);
  // Imran does not know Ravi's drivers or customers: nothing of that shipment may appear.
  assert.doesNotMatch((await ask(tokens.driver2, 'show shipments for Ravi')).data.answer, /Nisha|Gandhinagar|Ravi Solanki has/);

  // The driver who owns it can see it.
  assert.match((await ask(tokens.driver1, 'Where is SHP-GNR7F3UB?')).data.answer, /SHP-GNR7F3UB: Out for Delivery/);

  assert.equal((await ask(tokens.admin, '')).status, 400);
  assert.equal((await ask(tokens.admin, 'x'.repeat(501))).status, 400);
  assert.equal((await call('/ai/ask', { method: 'POST', body: { question: 'hi' } })).status, 401);
});

test('Socket.IO pushes a live update to the tracking room when the status changes', async () => {
  const shipment = await createShipment();
  const socket = connectSocket(base, { transports: ['websocket'] });
  try {
    await new Promise((resolve, reject) => {
      socket.on('connect', resolve);
      socket.on('connect_error', reject);
    });
    socket.emit('track:join', shipment.trackingId);
    await new Promise((resolve) => setTimeout(resolve, 100)); // give the server a moment to join the room

    const update = new Promise((resolve) => socket.once('tracking:update', resolve));
    await setStatus(shipment._id, 'Packed', tokens.admin);
    const data = await update;

    assert.equal(data.trackingId, shipment.trackingId);
    assert.equal(data.status, 'Packed');
    assert.equal('customerPhone' in data, false);
  } finally {
    socket.disconnect();
  }
});

// Keep this test last: once the limit is reached, further logins are blocked.
test('login is blocked after too many failed attempts', async () => {
  const wrong = () => call('/auth/login', { method: 'POST', body: { email: 'admin@track.test', password: 'wrong' } });
  let last;
  for (let i = 0; i < 9; i++) last = await wrong();
  assert.equal(last.status, 429);
  assert.match(last.data.error, /Too many attempts/);
});
