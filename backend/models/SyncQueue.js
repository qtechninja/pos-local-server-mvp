class SyncQueue {
  constructor(db) {
    this.db = db;
  }

  getAll({ status, limit = 50 } = {}) {
    let sql = 'SELECT * FROM sync_queue WHERE 1=1';
    const params = [];
    if (status) { sql += ' AND status = ?'; params.push(status); }
    sql += ' ORDER BY createdAt DESC LIMIT ?';
    params.push(limit);
    return this.db.prepare(sql).all(...params);
  }

  getById(id) {
    return this.db.prepare('SELECT * FROM sync_queue WHERE id = ?').get(id) || null;
  }

  getPending() {
    return this.db.prepare("SELECT * FROM sync_queue WHERE status = 'pending' ORDER BY createdAt ASC").all();
  }

  markSynced(id) {
    this.db.prepare("UPDATE sync_queue SET status = 'synced' WHERE id = ?").run(id);
  }

  markFailed(id, error) {
    this.db.prepare(
      "UPDATE sync_queue SET status = CASE WHEN attempts >= 5 THEN 'failed' ELSE 'pending' END, attempts = attempts + 1, lastError = ? WHERE id = ?"
    ).run(error, id);
  }

  retry(id) {
    this.db.prepare("UPDATE sync_queue SET status = 'pending', attempts = 0, lastError = NULL WHERE id = ?").run(id);
  }

  getStats() {
    const pending = this.db.prepare("SELECT COUNT(*) as count FROM sync_queue WHERE status = 'pending'").get().count;
    const synced = this.db.prepare("SELECT COUNT(*) as count FROM sync_queue WHERE status = 'synced'").get().count;
    const failed = this.db.prepare("SELECT COUNT(*) as count FROM sync_queue WHERE status = 'failed'").get().count;
    const total = this.db.prepare('SELECT COUNT(*) as count FROM sync_queue').get().count;
    const oldestPending = this.db.prepare("SELECT createdAt FROM sync_queue WHERE status = 'pending' ORDER BY createdAt ASC LIMIT 1").get();
    return {
      total,
      pending,
      synced,
      failed,
      oldestPending: oldestPending ? oldestPending.createdAt : null,
    };
  }
}

module.exports = SyncQueue;
