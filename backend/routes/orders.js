const express = require('express');
const router = express.Router();
const Order = require('../models/Order');

router.get('/', (req, res) => {
  try {
    const model = new Order(req.app.locals.db);
    const { status, syncStatus, limit, offset } = req.query;
    const orders = model.getAll({
      status,
      syncStatus,
      limit: limit ? parseInt(limit) : undefined,
      offset: offset ? parseInt(offset) : undefined,
    });
    res.json({ data: orders });
  } catch (err) {
    console.error('GET /orders error:', err);
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

router.get('/stats', (req, res) => {
  try {
    const model = new Order(req.app.locals.db);
    res.json({ data: model.getStats() });
  } catch (err) {
    console.error('GET /orders/stats error:', err);
    res.status(500).json({ error: 'Failed to fetch order stats' });
  }
});

router.get('/:id', (req, res) => {
  try {
    const model = new Order(req.app.locals.db);
    const order = model.getById(req.params.id);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    res.json({ data: order });
  } catch (err) {
    console.error('GET /orders/:id error:', err);
    res.status(500).json({ error: 'Failed to fetch order' });
  }
});

router.post('/', (req, res) => {
  try {
    const { deviceId, tableNumber, items } = req.body;
    if (!deviceId) return res.status(400).json({ error: 'deviceId is required' });

    const model = new Order(req.app.locals.db);
    const order = model.create({ deviceId, tableNumber, items });
    res.status(201).json({ data: order });
  } catch (err) {
    console.error('POST /orders error:', err);
    res.status(500).json({ error: 'Failed to create order' });
  }
});

router.put('/:id', (req, res) => {
  try {
    const { tableNumber, status } = req.body;
    const validStatuses = ['open', 'closed', 'void'];
    if (status && !validStatuses.includes(status)) {
      return res.status(400).json({ error: `status must be one of: ${validStatuses.join(', ')}` });
    }

    const model = new Order(req.app.locals.db);
    const order = model.update(req.params.id, { tableNumber, status });
    if (!order) return res.status(404).json({ error: 'Order not found' });
    res.json({ data: order });
  } catch (err) {
    console.error('PUT /orders/:id error:', err);
    res.status(500).json({ error: 'Failed to update order' });
  }
});

router.post('/:id/items', (req, res) => {
  try {
    const { menuItemName, quantity, unitPrice, modifiers } = req.body;
    if (!menuItemName) return res.status(400).json({ error: 'menuItemName is required' });
    if (!unitPrice && unitPrice !== 0) return res.status(400).json({ error: 'unitPrice is required' });

    const model = new Order(req.app.locals.db);
    const order = model.addItem(req.params.id, { menuItemName, quantity, unitPrice, modifiers });
    if (!order) return res.status(404).json({ error: 'Order not found' });
    res.status(201).json({ data: order });
  } catch (err) {
    console.error('POST /orders/:id/items error:', err);
    res.status(500).json({ error: 'Failed to add item' });
  }
});

router.put('/:id/close', (req, res) => {
  try {
    const model = new Order(req.app.locals.db);
    const order = model.close(req.params.id);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    res.json({ data: order });
  } catch (err) {
    console.error('PUT /orders/:id/close error:', err);
    res.status(500).json({ error: 'Failed to close order' });
  }
});

module.exports = router;
