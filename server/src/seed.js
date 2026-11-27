// Demo data. Runs automatically the first time the server starts with an empty database,
// so the app has something to show. Demo logins are listed in the README.
import bcrypt from 'bcryptjs';
import { User } from './models/User.js';
import { Shipment } from './models/Shipment.js';
import { STATUS_FLOW } from './statusFlow.js';

export const DEMO_PASSWORD = 'Demo@123';

const USERS = [
  ['Asha Patel', 'admin@track.test', 'admin'],
  ['Ravi Solanki', 'driver1@track.test', 'driver'],
  ['Imran Shaikh', 'driver2@track.test', 'driver'],
];
const ADMIN = 'Asha Patel';
const DRIVERS = ['Ravi Solanki', 'Imran Shaikh'];

// [tracking id, customer, phone, pickup, delivery, item, weight kg, status, driver index (or null), created N hours ago]
const SHIPMENTS = [
  ['SHP-AHD4K7Q2', 'Mehul Shah', '98250 11001', 'Makarpura GIDC, Vadodara', '14 Shreeji Society, Satellite, Ahmedabad', 'Pharma cartons (2 boxes)', 12.5, 'Placed', null, 3],
  ['SHP-SRT9M2XA', 'Priya Desai', '98250 11002', 'Makarpura GIDC, Vadodara', '7 Ghod Dod Road, Surat', 'Kitchen mixer grinder', 4.2, 'Placed', null, 20],
  ['SHP-VAD3P8LK', 'Kiran Joshi', '98250 11003', 'Makarpura GIDC, Vadodara', '22 Alkapuri Arcade, Vadodara', 'Office chairs (set of 2)', 18, 'Packed', 0, 30],
  ['SHP-BVN2H5CD', 'Farida Vohra', '98250 11004', 'Naroda GIDC, Ahmedabad', '5 Waghawadi Road, Bhavnagar', 'Packaging rolls', 25, 'Dispatched', 0, 50],
  ['SHP-JMN8R4YE', 'Harsh Trivedi', '98250 11005', 'Naroda GIDC, Ahmedabad', '31 Park Colony, Jamnagar', 'Laptop and accessories', 3.1, 'Dispatched', 1, 44],
  ['SHP-GNR7F3UB', 'Nisha Parmar', '98250 11006', 'Makarpura GIDC, Vadodara', 'Sector 21, Gandhinagar', 'Books (1 carton)', 9.8, 'Out for Delivery', 0, 70],
  ['SHP-AND5V9NM', 'Jignesh Rana', '98250 11007', 'Makarpura GIDC, Vadodara', '12 Amul Dairy Road, Anand', 'Dairy equipment spare parts', 32, 'Out for Delivery', 1, 60],
  ['SHP-BRC2J6GH', 'Sneha Mistry', '98250 11008', 'Udhna, Surat', '9 Station Road, Bharuch', 'Textile samples', 6.4, 'Delivered', 1, 120],
  ['SHP-RJK6T3WZ', 'Dhaval Kotak', '98250 11009', 'Naroda GIDC, Ahmedabad', '18 Kalawad Road, Rajkot', 'Ceramic tiles (4 boxes)', 48, 'Delivered', 0, 150],
  ['SHP-NVS8L7QR', 'Pooja Naik', '98250 11010', 'Udhna, Surat', '3 Lunsikui, Navsari', 'LED television 43 inch', 11, 'Cancelled', null, 96],
];

// How many hours after the order each step happened, plus the note and place shown in the timeline.
const STEPS = {
  Placed: { afterHours: 0, note: 'Order received', location: '' },
  Packed: { afterHours: 4, note: 'Packed and labelled', location: 'Warehouse' },
  Dispatched: { afterHours: 20, note: 'Handed over to driver', location: 'Warehouse' },
  'Out for Delivery': { afterHours: 44, note: 'On the way to the customer', location: 'Local delivery hub' },
  Delivered: { afterHours: 50, note: 'Received by customer', location: 'Customer address' },
};

const HOUR = 60 * 60 * 1000;

// Builds the timeline a shipment would have if it reached the given status.
function buildHistory(status, createdAt, driverName) {
  // A cancelled shipment in the demo data was cancelled after being packed.
  const reached = status === 'Cancelled' ? 'Packed' : status;
  const steps = STATUS_FLOW.slice(0, STATUS_FLOW.indexOf(reached) + 1);

  const history = steps.map((step) => ({
    status: step,
    note: STEPS[step].note,
    location: STEPS[step].location,
    // Warehouse steps are done by the admin, delivery steps by the driver.
    by: step === 'Out for Delivery' || step === 'Delivered' ? driverName : ADMIN,
    at: new Date(createdAt.getTime() + STEPS[step].afterHours * HOUR),
  }));

  if (status === 'Cancelled') {
    history.push({
      status: 'Cancelled',
      note: 'Cancelled on customer request',
      location: 'Warehouse',
      by: ADMIN,
      at: new Date(createdAt.getTime() + 10 * HOUR),
    });
  }
  return history;
}

export async function seedIfEmpty() {
  if ((await User.countDocuments()) > 0) return;

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const users = await User.insertMany(USERS.map(([name, email, role]) => ({ name, email, role, passwordHash })));
  const driverIds = users.filter((u) => u.role === 'driver').map((u) => u._id);

  const shipments = SHIPMENTS.map((row) => {
    const [trackingId, customerName, customerPhone, pickupAddress, deliveryAddress,
      itemDescription, weightKg, status, driverIndex, hoursAgo] = row;
    const createdAt = new Date(Date.now() - hoursAgo * HOUR);
    const history = buildHistory(status, createdAt, DRIVERS[driverIndex]);
    return {
      trackingId, customerName, customerPhone, pickupAddress, deliveryAddress, itemDescription, weightKg,
      status, history, createdAt,
      driver: driverIndex === null ? null : driverIds[driverIndex],
      updatedAt: history[history.length - 1].at, // last change = last timeline entry
    };
  });
  // timestamps: false keeps the createdAt / updatedAt values we set above.
  await Shipment.insertMany(shipments, { timestamps: false });

  console.log(`Seeded ${users.length} users and ${shipments.length} shipments (demo password: ${DEMO_PASSWORD})`);
}
