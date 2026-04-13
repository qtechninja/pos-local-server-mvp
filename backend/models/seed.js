const crypto = require('crypto');

function uid() {
  return crypto.randomUUID();
}

function minutesAgo(m) {
  return new Date(Date.now() - m * 60000).toISOString().replace('T', ' ').slice(0, 19);
}

function seedDatabase(db) {
  const existing = db.prepare('SELECT COUNT(*) as count FROM devices').get();
  if (existing.count > 0) return;

  const devices = [
    { id: uid(), name: 'iPad Bar 1', deviceType: 'ipad', lastSeen: minutesAgo(1), isOnline: 1, registeredAt: minutesAgo(10080) },
    { id: uid(), name: 'iPad Bar 2', deviceType: 'ipad', lastSeen: minutesAgo(3), isOnline: 1, registeredAt: minutesAgo(10080) },
    { id: uid(), name: 'iPad Patio', deviceType: 'ipad', lastSeen: minutesAgo(0), isOnline: 1, registeredAt: minutesAgo(7200) },
    { id: uid(), name: 'iPad Host Stand', deviceType: 'ipad', lastSeen: minutesAgo(2), isOnline: 1, registeredAt: minutesAgo(5040) },
    { id: uid(), name: 'Kitchen Display', deviceType: 'kds', lastSeen: minutesAgo(0), isOnline: 1, registeredAt: minutesAgo(10080) },
    { id: uid(), name: 'Back Office Terminal', deviceType: 'terminal', lastSeen: minutesAgo(45), isOnline: 0, registeredAt: minutesAgo(10080) },
  ];

  const insertDevice = db.prepare(
    'INSERT INTO devices (id, name, deviceType, lastSeen, isOnline, registeredAt) VALUES (?, ?, ?, ?, ?, ?)'
  );
  for (const d of devices) {
    insertDevice.run(d.id, d.name, d.deviceType, d.lastSeen, d.isOnline, d.registeredAt);
  }

  const menuItems = [
    { name: 'Classic Burger', price: 14.99 },
    { name: 'Caesar Salad', price: 11.50 },
    { name: 'Margherita Pizza', price: 16.99 },
    { name: 'Fish & Chips', price: 18.50 },
    { name: 'Grilled Salmon', price: 24.99 },
    { name: 'Chicken Wings (12pc)', price: 13.99 },
    { name: 'Truffle Fries', price: 9.50 },
    { name: 'Craft IPA Pint', price: 8.50 },
    { name: 'House Red Wine', price: 12.00 },
    { name: 'Sparkling Water', price: 4.50 },
    { name: 'Espresso Martini', price: 15.00 },
    { name: 'Cheesecake Slice', price: 10.99 },
  ];

  const TAX_RATE = 0.085;

  const ordersData = [
    { deviceIdx: 0, table: 5, status: 'open', syncStatus: 'synced', cloudId: 'cloud-1001', mins: 12, items: [0, 7, 7, 6] },
    { deviceIdx: 0, table: 8, status: 'open', syncStatus: 'synced', cloudId: 'cloud-1002', mins: 25, items: [2, 2, 8, 8, 9] },
    { deviceIdx: 1, table: 3, status: 'open', syncStatus: 'pending', cloudId: null, mins: 5, items: [4, 10, 9] },
    { deviceIdx: 2, table: 14, status: 'open', syncStatus: 'synced', cloudId: 'cloud-1003', mins: 40, items: [1, 3, 7, 11] },
    { deviceIdx: 2, table: 15, status: 'closed', syncStatus: 'synced', cloudId: 'cloud-1004', mins: 90, items: [0, 0, 5, 6, 7, 7] },
    { deviceIdx: 3, table: 1, status: 'open', syncStatus: 'synced', cloudId: 'cloud-1005', mins: 8, items: [5, 7, 7] },
    { deviceIdx: 0, table: 6, status: 'closed', syncStatus: 'synced', cloudId: 'cloud-1006', mins: 120, items: [2, 1, 8, 10, 11] },
    { deviceIdx: 1, table: 10, status: 'closed', syncStatus: 'synced', cloudId: 'cloud-1007', mins: 180, items: [4, 4, 9, 9, 11, 11] },
    { deviceIdx: 2, table: 12, status: 'open', syncStatus: 'error', cloudId: null, mins: 55, items: [0, 3, 7] },
    { deviceIdx: 3, table: 2, status: 'void', syncStatus: 'synced', cloudId: 'cloud-1008', mins: 150, items: [5] },
    { deviceIdx: 0, table: 7, status: 'open', syncStatus: 'pending', cloudId: null, mins: 2, items: [10, 10, 6] },
    { deviceIdx: 1, table: 9, status: 'closed', syncStatus: 'synced', cloudId: 'cloud-1009', mins: 200, items: [0, 1, 3, 8, 11] },
  ];

  const insertOrder = db.prepare(
    'INSERT INTO orders (id, deviceId, tableNumber, status, subtotal, tax, total, syncStatus, cloudId, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
  );
  const insertItem = db.prepare(
    'INSERT INTO order_items (id, orderId, menuItemName, quantity, unitPrice, modifiers, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );

  const modifierOptions = [
    '[]',
    '["No onions"]',
    '["Extra cheese"]',
    '["Gluten free"]',
    '["Side ranch"]',
    '["Medium rare"]',
  ];

  for (const o of ordersData) {
    const orderId = uid();
    const device = devices[o.deviceIdx];
    const created = minutesAgo(o.mins);
    const updated = minutesAgo(Math.max(0, o.mins - 5));

    const itemGroups = {};
    for (const idx of o.items) {
      itemGroups[idx] = (itemGroups[idx] || 0) + 1;
    }

    let subtotal = 0;
    for (const [idx, qty] of Object.entries(itemGroups)) {
      subtotal += menuItems[idx].price * qty;
    }
    const tax = Math.round(subtotal * TAX_RATE * 100) / 100;
    const total = Math.round((subtotal + tax) * 100) / 100;

    insertOrder.run(orderId, device.id, o.table, o.status, subtotal, tax, total, o.syncStatus, o.cloudId, created, updated);

    for (const [idx, qty] of Object.entries(itemGroups)) {
      const item = menuItems[idx];
      const mod = modifierOptions[Math.floor(Math.random() * modifierOptions.length)];
      insertItem.run(uid(), orderId, item.name, qty, item.price, mod, created);
    }
  }

  const insertSync = db.prepare(
    'INSERT INTO sync_queue (entityType, entityId, action, payload, attempts, lastError, status, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  );

  const pendingOrders = db.prepare("SELECT id FROM orders WHERE syncStatus = 'pending'").all();
  for (const po of pendingOrders) {
    insertSync.run('order', po.id, 'create', JSON.stringify({ orderId: po.id }), 0, null, 'pending', minutesAgo(2));
  }

  const errorOrders = db.prepare("SELECT id FROM orders WHERE syncStatus = 'error'").all();
  for (const eo of errorOrders) {
    insertSync.run('order', eo.id, 'create', JSON.stringify({ orderId: eo.id }), 3, 'Connection timeout: cloud endpoint unreachable', 'failed', minutesAgo(50));
  }

  insertSync.run('order', uid(), 'update', '{}', 1, 'HTTP 503 Service Unavailable', 'pending', minutesAgo(10));
  insertSync.run('device', devices[5].id, 'heartbeat', '{}', 2, 'Network error', 'failed', minutesAgo(40));

  console.log('Database seeded with sample data');
}

module.exports = { seedDatabase };
