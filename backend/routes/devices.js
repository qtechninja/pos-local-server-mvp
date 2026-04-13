const express = require('express');
const router = express.Router();
const Device = require('../models/Device');

router.get('/', (req, res) => {
  try {
    const model = new Device(req.app.locals.db);
    const devices = model.getAll();
    res.json({ data: devices });
  } catch (err) {
    console.error('GET /devices error:', err);
    res.status(500).json({ error: 'Failed to fetch devices' });
  }
});

router.get('/stats', (req, res) => {
  try {
    const model = new Device(req.app.locals.db);
    res.json({ data: model.getStats() });
  } catch (err) {
    console.error('GET /devices/stats error:', err);
    res.status(500).json({ error: 'Failed to fetch device stats' });
  }
});

router.get('/:id', (req, res) => {
  try {
    const model = new Device(req.app.locals.db);
    const device = model.getById(req.params.id);
    if (!device) return res.status(404).json({ error: 'Device not found' });
    res.json({ data: device });
  } catch (err) {
    console.error('GET /devices/:id error:', err);
    res.status(500).json({ error: 'Failed to fetch device' });
  }
});

router.post('/register', (req, res) => {
  try {
    const { name, deviceType } = req.body;
    if (!name) return res.status(400).json({ error: 'name is required' });

    const validTypes = ['ipad', 'kds', 'terminal', 'printer'];
    if (deviceType && !validTypes.includes(deviceType)) {
      return res.status(400).json({ error: `deviceType must be one of: ${validTypes.join(', ')}` });
    }

    const model = new Device(req.app.locals.db);
    const device = model.register({ name, deviceType });
    res.status(201).json({ data: device });
  } catch (err) {
    console.error('POST /devices/register error:', err);
    res.status(500).json({ error: 'Failed to register device' });
  }
});

router.post('/:id/heartbeat', (req, res) => {
  try {
    const model = new Device(req.app.locals.db);
    const device = model.heartbeat(req.params.id);
    if (!device) return res.status(404).json({ error: 'Device not found' });
    res.json({ data: device });
  } catch (err) {
    console.error('POST /devices/:id/heartbeat error:', err);
    res.status(500).json({ error: 'Failed to update heartbeat' });
  }
});

module.exports = router;
