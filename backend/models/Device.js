const crypto = require('crypto');

class Device {
  constructor(db) {
    this.db = db;
  }

  getAll() {
    return this.db.prepare('SELECT * FROM devices ORDER BY isOnline DESC, lastSeen DESC').all();
  }

  getById(id) {
    return this.db.prepare('SELECT * FROM devices WHERE id = ?').get(id) || null;
  }

  register({ name, deviceType = 'ipad' }) {
    const id = crypto.randomUUID();
    const now = new Date().toISOString().replace('T', ' ').slice(0, 19);
    this.db.prepare(
      'INSERT INTO devices (id, name, deviceType, lastSeen, isOnline, registeredAt) VALUES (?, ?, ?, ?, 1, ?)'
    ).run(id, name, deviceType, now, now);
    return this.getById(id);
  }

  heartbeat(id) {
    const now = new Date().toISOString().replace('T', ' ').slice(0, 19);
    const result = this.db.prepare(
      'UPDATE devices SET lastSeen = ?, isOnline = 1 WHERE id = ?'
    ).run(now, id);
    if (result.changes === 0) return null;
    return this.getById(id);
  }

  getStats() {
    const total = this.db.prepare('SELECT COUNT(*) as count FROM devices').get().count;
    const online = this.db.prepare('SELECT COUNT(*) as count FROM devices WHERE isOnline = 1').get().count;
    const offline = total - online;
    const types = this.db.prepare('SELECT deviceType, COUNT(*) as count FROM devices GROUP BY deviceType').all();
    return { total, online, offline, types };
  }
}

module.exports = Device;
