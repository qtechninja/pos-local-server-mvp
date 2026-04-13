const crypto = require('crypto');

class Order {
  constructor(db) {
    this.db = db;
  }

  getAll({ status, syncStatus, limit = 50, offset = 0 } = {}) {
    let sql = 'SELECT * FROM orders WHERE 1=1';
    const params = [];
    if (status) { sql += ' AND status = ?'; params.push(status); }
    if (syncStatus) { sql += ' AND syncStatus = ?'; params.push(syncStatus); }
    sql += ' ORDER BY createdAt DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);

    const orders = this.db.prepare(sql).all(...params);
    return orders.map(o => this._withItems(o));
  }

  getById(id) {
    const order = this.db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
    if (!order) return null;
    return this._withItems(order);
  }

  create({ deviceId, tableNumber, items = [] }) {
    const id = crypto.randomUUID();
    const now = new Date().toISOString().replace('T', ' ').slice(0, 19);

    this.db.prepare(
      'INSERT INTO orders (id, deviceId, tableNumber, status, subtotal, tax, total, syncStatus, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(id, deviceId, tableNumber || null, 'open', 0, 0, 0, 'pending', now, now);

    if (items.length > 0) {
      for (const item of items) {
        this._addItem(id, item, now);
      }
      this._recalcTotals(id, now);
    }

    this._enqueueSync(id, 'create');
    return this.getById(id);
  }

  update(id, { tableNumber, status }) {
    const order = this.db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
    if (!order) return null;

    const now = new Date().toISOString().replace('T', ' ').slice(0, 19);
    const newTable = tableNumber !== undefined ? tableNumber : order.tableNumber;
    const newStatus = status || order.status;

    this.db.prepare(
      'UPDATE orders SET tableNumber = ?, status = ?, syncStatus = ?, updatedAt = ? WHERE id = ?'
    ).run(newTable, newStatus, 'pending', now, id);

    this._enqueueSync(id, 'update');
    return this.getById(id);
  }

  addItem(orderId, item) {
    const order = this.db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
    if (!order) return null;

    const now = new Date().toISOString().replace('T', ' ').slice(0, 19);
    const newItem = this._addItem(orderId, item, now);
    this._recalcTotals(orderId, now);
    this._enqueueSync(orderId, 'update');

    return this.getById(orderId);
  }

  close(id) {
    const order = this.db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
    if (!order) return null;

    const now = new Date().toISOString().replace('T', ' ').slice(0, 19);
    this.db.prepare(
      "UPDATE orders SET status = 'closed', syncStatus = 'pending', updatedAt = ? WHERE id = ?"
    ).run(now, id);

    this._enqueueSync(id, 'update');
    return this.getById(id);
  }

  getStats() {
    const total = this.db.prepare('SELECT COUNT(*) as count FROM orders').get().count;
    const open = this.db.prepare("SELECT COUNT(*) as count FROM orders WHERE status = 'open'").get().count;
    const closed = this.db.prepare("SELECT COUNT(*) as count FROM orders WHERE status = 'closed'").get().count;
    const synced = this.db.prepare("SELECT COUNT(*) as count FROM orders WHERE syncStatus = 'synced'").get().count;
    const pending = this.db.prepare("SELECT COUNT(*) as count FROM orders WHERE syncStatus = 'pending'").get().count;
    const errored = this.db.prepare("SELECT COUNT(*) as count FROM orders WHERE syncStatus = 'error'").get().count;
    const revenue = this.db.prepare("SELECT COALESCE(SUM(total), 0) as total FROM orders WHERE status IN ('open', 'closed')").get().total;

    return { total, open, closed, synced, pending, errored, revenue: Math.round(revenue * 100) / 100 };
  }

  _withItems(order) {
    const items = this.db.prepare('SELECT * FROM order_items WHERE orderId = ? ORDER BY createdAt').all(order.id);
    return {
      ...order,
      items: items.map(i => ({ ...i, modifiers: JSON.parse(i.modifiers || '[]') })),
    };
  }

  _addItem(orderId, item, now) {
    const id = crypto.randomUUID();
    const modifiers = JSON.stringify(item.modifiers || []);
    this.db.prepare(
      'INSERT INTO order_items (id, orderId, menuItemName, quantity, unitPrice, modifiers, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(id, orderId, item.menuItemName, item.quantity || 1, item.unitPrice, modifiers, now);
    return id;
  }

  _recalcTotals(orderId, now) {
    const items = this.db.prepare('SELECT quantity, unitPrice FROM order_items WHERE orderId = ?').all(orderId);
    const subtotal = items.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0);
    const tax = Math.round(subtotal * 0.085 * 100) / 100;
    const total = Math.round((subtotal + tax) * 100) / 100;
    this.db.prepare(
      'UPDATE orders SET subtotal = ?, tax = ?, total = ?, updatedAt = ? WHERE id = ?'
    ).run(Math.round(subtotal * 100) / 100, tax, total, now, orderId);
  }

  _enqueueSync(orderId, action) {
    this.db.prepare(
      "INSERT INTO sync_queue (entityType, entityId, action, payload, status, createdAt) VALUES ('order', ?, ?, ?, 'pending', datetime('now'))"
    ).run(orderId, action, JSON.stringify({ orderId }));
  }
}

module.exports = Order;
