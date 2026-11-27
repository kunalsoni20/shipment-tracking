// Built-in assistant: answers common shipment questions WITHOUT any AI service or API key.
//
// How it works: it looks for keywords in the question ("delayed", "unassigned", "driver"...),
// decides what the user is asking for, and builds the answer from the shipment snapshot.
// It is ordinary code, not an AI model, so it only understands the kinds of question
// listed in the help text below. When an API key is configured, routes/ai.js uses Claude instead.
//
// The snapshot is built in routes/ai.js. A driver's snapshot holds only that driver's own
// shipments, so this file can never show a driver someone else's data.

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const STATUSES = ['Placed', 'Packed', 'Dispatched', 'Out for Delivery', 'Delivered', 'Cancelled'];

// A shipment with no status change for longer than this is treated as delayed.
const DELAY_DAYS = 2;

const isFinished = (s) => s.status === 'Delivered' || s.status === 'Cancelled';
const plural = (n) => `${n} shipment${n === 1 ? '' : 's'}`;

// "5 hours", "3 days 4 hours": how much time lies between two moments.
function duration(from, to) {
  const hours = Math.max(0, Math.floor((new Date(to) - new Date(from)) / HOUR));
  if (hours < 1) return 'less than an hour';
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'}`;
  const days = Math.floor(hours / 24);
  const rest = hours % 24;
  return `${days} day${days === 1 ? '' : 's'}${rest ? ` ${rest} hour${rest === 1 ? '' : 's'}` : ''}`;
}

// "27 Nov 2026, 10:15 am"
function dateTime(value) {
  return new Date(value).toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit',
  });
}

// Join lines into a list, cutting very long lists short.
function lines(items, max = 15) {
  if (items.length <= max) return items.join('\n');
  return [...items.slice(0, max), `...and ${items.length - max} more.`].join('\n');
}

// One shipment as one line of a list.
function oneLine(s) {
  return `- ${s.trackingId}: ${s.customer}, to ${s.deliveryAddress} (${s.status}, driver: ${s.driver || 'not assigned'})`;
}

// Everything about one shipment.
function describeShipment(s, now) {
  const out = [
    `${s.trackingId}: ${s.status}.`,
    `Customer: ${s.customer}. Item: ${s.item} (${s.weightKg} kg).`,
    `From ${s.pickupAddress} to ${s.deliveryAddress}.`,
    `Driver: ${s.driver || 'not assigned'}.`,
    `Last update: ${dateTime(s.lastUpdate)} (${duration(s.lastUpdate, now)} ago)` +
      `${s.lastNote ? `, note "${s.lastNote}"` : ''}${s.lastLocation ? `, at ${s.lastLocation}` : ''}.`,
  ];
  return out.join('\n');
}

function helpText(isDriver) {
  const common = [
    '- Give me a summary. (counts per status)',
    '- What is out for delivery?',
    '- What was delivered today? (or this week)',
    '- Which shipments are delayed or stuck?',
    '- Where is SHP-GNR7F3UB? (any tracking ID)',
    '- Show shipments for a customer name, or for a city such as Surat.',
    '- Which shipments were cancelled?',
  ];
  const adminOnly = [
    '- Which shipments have no driver?',
    '- Which driver has the most active deliveries?',
    '- Show shipments for a driver name.',
  ];
  return 'I can answer questions like:\n' + [...common, ...(isDriver ? [] : adminOnly)].join('\n');
}

// Words that are too common to identify a customer, a city or a driver.
const COMMON = new Set([
  'what', 'which', 'where', 'when', 'show', 'tell', 'give', 'list', 'find', 'have', 'does', 'with',
  'from', 'that', 'this', 'there', 'their', 'about', 'many', 'much', 'please', 'need', 'want',
  'shipment', 'shipments', 'parcel', 'parcels', 'order', 'orders', 'delivery', 'deliveries',
  'customer', 'customers', 'driver', 'drivers', 'status', 'each', 'every', 'city', 'address',
  'going', 'sent', 'send', 'name', 'named', 'today', 'week', 'road', 'street', 'area', 'near',
  'into', 'total', 'count', 'counts', 'number', 'current', 'right', 'were', 'will', 'been', 'them',
]);

// The meaningful words of a question or of a name / address, in lower case.
const words = (text) => text.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length >= 4 && !COMMON.has(w));

// Shipments where the chosen text field shares a whole word with the question.
function matchWords(questionWords, shipments, field) {
  return shipments.filter((s) => {
    const own = words(s[field]);
    return questionWords.some((w) => own.includes(w));
  });
}

// Counts per status, one line each.
function statusCounts(shipments) {
  return STATUSES.map((status) => `- ${status}: ${shipments.filter((s) => s.status === status).length}`);
}

export function answerBuiltin(question, snapshot, user) {
  const q = question.toLowerCase();
  const { shipments, now } = snapshot;
  const isDriver = user?.role === 'driver';
  // Drivers see only their own shipments, so the wording says "your shipments".
  const mine = isDriver ? ' assigned to you' : '';
  const active = shipments.filter((s) => !isFinished(s));

  // A plain list answer: a heading with the count, then one line per shipment.
  const listAnswer = (items, heading, nothing) =>
    items.length ? `${heading}\n${lines(items.map(oneLine))}` : nothing;

  // 1. A tracking ID in the question always means "tell me about this shipment".
  const idInQuestion = q.match(/shp-[a-z0-9]+/);
  if (idInQuestion) {
    const found = shipments.find((s) => s.trackingId.toLowerCase() === idInQuestion[0]);
    if (found) return describeShipment(found, now);
    return `No shipment with tracking ID ${idInQuestion[0].toUpperCase()} was found${isDriver ? ' among your shipments' : ''}.`;
  }

  // 2. Shipments without a driver.
  if (/unassigned|not assigned|no driver|without (a )?driver|needs? a driver/.test(q)) {
    const open = active.filter((s) => !s.driver);
    return listAnswer(open, `${plural(open.length)} still to be delivered with no driver:`,
      isDriver ? 'Every shipment in your list is assigned to you.' : 'Every open shipment has a driver.');
  }

  // 3. Delayed or stuck: not finished and no status change for more than 2 days.
  if (/delay|stuck|\blate\b|overdue|not moving|held up|slow/.test(q)) {
    const delayed = active
      .filter((s) => new Date(now) - new Date(s.lastUpdate) > DELAY_DAYS * DAY)
      .sort((a, b) => new Date(a.lastUpdate) - new Date(b.lastUpdate)); // longest wait first
    if (!delayed.length) return `No shipment${mine} is delayed. Every open shipment changed status in the last ${DELAY_DAYS} days.`;
    return `${plural(delayed.length)}${mine} with no status change for more than ${DELAY_DAYS} days:\n` +
      lines(delayed.map((s) =>
        `- ${s.trackingId}: ${s.customer}, ${s.status} for ${duration(s.lastUpdate, now)} (driver: ${s.driver || 'not assigned'})`));
  }

  // 4. Delivered today, this week (the last 7 days), or ever.
  if (/delivered|completed/.test(q)) {
    const delivered = shipments.filter((s) => s.status === 'Delivered');
    const line = (s) => `- ${s.trackingId}: ${s.customer}, delivered ${dateTime(s.lastUpdate)} by ${s.driver || 'unknown driver'}`;
    if (/today/.test(q)) {
      const today = delivered.filter((s) => new Date(s.lastUpdate).toDateString() === new Date(now).toDateString());
      if (!today.length) return `No shipment${mine} was delivered today.`;
      return `${plural(today.length)}${mine} delivered today:\n${lines(today.map(line))}`;
    }
    if (/week|7 days/.test(q)) {
      const week = delivered.filter((s) => new Date(now) - new Date(s.lastUpdate) <= 7 * DAY);
      if (!week.length) return `No shipment${mine} was delivered in the last 7 days.`;
      return `${plural(week.length)}${mine} delivered in the last 7 days:\n${lines(week.map(line))}`;
    }
    if (!delivered.length) return `No shipment${mine} has been delivered yet.`;
    return `${plural(delivered.length)}${mine} delivered:\n${lines(delivered.map(line))}`;
  }

  // 5. Out for delivery right now.
  if (/out for delivery|on the way|on the road/.test(q)) {
    const out = shipments.filter((s) => s.status === 'Out for Delivery');
    return listAnswer(out, `${plural(out.length)}${mine} out for delivery:`, `No shipment${mine} is out for delivery right now.`);
  }

  // 6. Cancelled.
  if (/cancel/.test(q)) {
    const cancelled = shipments.filter((s) => s.status === 'Cancelled');
    if (!cancelled.length) return `No shipment${mine} has been cancelled.`;
    return `${plural(cancelled.length)} cancelled:\n` +
      lines(cancelled.map((s) => `- ${s.trackingId}: ${s.customer}, cancelled ${dateTime(s.lastUpdate)}${s.lastNote ? ` (${s.lastNote})` : ''}`));
  }

  // 7. A driver mentioned by name: list that driver's shipments.
  const questionWords = words(q);
  const namedDriver = snapshot.drivers.find((name) => words(name).some((w) => questionWords.includes(w)));
  if (namedDriver) {
    const own = shipments.filter((s) => s.driver === namedDriver);
    const open = own.filter((s) => !isFinished(s));
    if (!own.length) return `${namedDriver} has no shipments.`;
    return `${namedDriver} has ${plural(own.length)}, ${open.length} still to be delivered:\n${lines(own.map(oneLine))}`;
  }

  // 8. Shipments per driver, and who has the most active deliveries.
  if (/per driver|each driver|by driver|which driver|what driver|busiest|workload|most (active )?deliver/.test(q)) {
    const rows = snapshot.drivers
      .map((name) => ({
        name,
        active: active.filter((s) => s.driver === name).length,
        total: shipments.filter((s) => s.driver === name).length,
      }))
      .sort((a, b) => b.active - a.active || b.total - a.total);
    if (!rows.length) return 'There are no drivers yet.';
    const top = rows[0];
    const first = top.active === 0
      ? 'No driver has an active delivery right now.'
      : isDriver
        ? `You have ${top.active} active deliveries.`
        : `${top.name} has the most active deliveries (${top.active}).`;
    return `${first}\n` + lines(rows.map((r) => `- ${r.name}: ${r.active} active, ${r.total} in total`));
  }

  // 9. A customer mentioned by name, or a city / address word.
  //    Customer names are checked first, then delivery addresses, then pickup addresses.
  if (questionWords.length) {
    for (const [field, label] of [['customer', 'for that customer'], ['deliveryAddress', 'going there'], ['pickupAddress', 'picked up there']]) {
      const found = matchWords(questionWords, shipments, field);
      if (found.length === 1) return describeShipment(found[0], now);
      if (found.length > 1) return `${plural(found.length)}${mine} ${label}:\n${lines(found.map(oneLine))}`;
    }
  }

  // 10. One of the other statuses: Placed, Packed or Dispatched.
  for (const status of ['Placed', 'Packed', 'Dispatched']) {
    if (new RegExp(`\\b${status.toLowerCase()}\\b`).test(q)) {
      const found = shipments.filter((s) => s.status === status);
      return listAnswer(found, `${plural(found.length)}${mine} with status ${status}:`, `No shipment${mine} has the status ${status}.`);
    }
  }

  // 11. Overview: counts per status.
  if (/summary|overview|status|how many|count|total|report/.test(q)) {
    const out = [
      `${plural(shipments.length)}${mine}, ${active.length} still to be delivered.`,
      ...statusCounts(shipments),
    ];
    if (!isDriver) out.push(`${active.filter((s) => !s.driver).length} open shipment(s) have no driver.`);
    // The snapshot is limited in size. Say so when older shipments were left out.
    if (snapshot.total > shipments.length) {
      out.push(`Only the ${shipments.length} most recently updated of ${snapshot.total} shipments are counted.`);
    }
    return out.join('\n');
  }

  // 12. Everything still to be delivered.
  if (/active|in progress|pending|\bopen\b|in transit/.test(q)) {
    return listAnswer(active, `${plural(active.length)}${mine} still to be delivered:`, `No shipment${mine} is waiting to be delivered.`);
  }

  return `I did not understand that question.\n${helpText(isDriver)}`;
}
