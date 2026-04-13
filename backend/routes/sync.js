const express = require('express');
const router = express.Router();
const SyncQueue = require('../models/SyncQueue');
const Order = require('../models/Order');

let cloudOnline = true;

router.get('/status', (req, res) => {
  try {
    const syncModel = new SyncQueue(req.app.locals.db);
    const orderModel = new Order(req.app.locals.db);
    const syncStats = syncModel.getStats();
    const orderStats = orderModel.getStats();

    res.json({
      data: {
        cloudConnected: cloudOnline,
        lastSyncAt: new Date().toISOString().replace('T', ' ').slice(0, 19),
        queue: syncStats,
        orders: {
          synced: orderStats.synced,
          pending: orderStats.pending,
          errored: orderStats.errored,
        },
      },
    });
  } catch (err) {
    console.error('GET /sync/status error:', err);
    res.status(500).json({ error: 'Failed to fetch sync status' });
  }
});

router.post('/trigger', (req, res) => {
  try {
    const syncModel = new SyncQueue(req.app.locals.db);
    const orderModel = new Order(req.app.locals.db);
    const pending = syncModel.getPending();

    let synced = 0;
    let failed = 0;

    for (const item of pending) {
      if (cloudOnline) {
        syncModel.markSynced(item.id);
        if (item.entityType === 'order') {
          const cloudId = `cloud-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
          req.app.locals.db.prepare(
            "UPDATE orders SET syncStatus = 'synced', cloudId = ? WHERE id = ?"
          ).run(cloudId, item.entityId);
        }
        synced++;
      } else {
        syncModel.markFailed(item.id, 'Cloud endpoint unreachable');
        failed++;
      }
    }

    res.json({
      data: {
        processed: pending.length,
        synced,
        failed,
        cloudOnline,
      },
    });
  } catch (err) {
    console.error('POST /sync/trigger error:', err);
    res.status(500).json({ error: 'Failed to trigger sync' });
  }
});

router.get('/queue', (req, res) => {
  try {
    const model = new SyncQueue(req.app.locals.db);
    const { status } = req.query;
    const items = model.getAll({ status });
    res.json({ data: items });
  } catch (err) {
    console.error('GET /sync/queue error:', err);
    res.status(500).json({ error: 'Failed to fetch sync queue' });
  }
});

router.post('/queue/:id/retry', (req, res) => {
  try {
    const model = new SyncQueue(req.app.locals.db);
    const item = model.getById(parseInt(req.params.id));
    if (!item) return res.status(404).json({ error: 'Queue item not found' });
    model.retry(item.id);
    res.json({ data: model.getById(item.id) });
  } catch (err) {
    console.error('POST /sync/queue/:id/retry error:', err);
    res.status(500).json({ error: 'Failed to retry sync item' });
  }
});

router.post('/cloud/toggle', (req, res) => {
  cloudOnline = !cloudOnline;
  res.json({ data: { cloudOnline } });
});

router.get('/cloud/status', (req, res) => {
  res.json({ data: { cloudOnline } });
});

module.exports = router;
