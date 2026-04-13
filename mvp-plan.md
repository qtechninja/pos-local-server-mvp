# MVP Plan: POS Local Server MVP

## Description
A demo showing a local in-store server that syncs POS orders between iPad devices and a cloud backend, with offline resilience and clean API documentation.

## Tech Stack
- **frontend**: React + Vite + Tailwind CSS
- **backend**: Node.js + Express
- **database**: SQLite (better-sqlite3)
- **testing**: Playwright

## Features
1. Local Server Dashboard — real-time view of sync status, connected devices, and queue depth between local and cloud
2. Order Management API — clean, documented REST endpoints for creating, updating, and retrieving orders/checks with consistent response format
3. Offline Queue & Sync Engine — orders persist locally when cloud is unreachable, auto-sync with conflict resolution when connectivity restores
4. Interactive API Documentation — Swagger/OpenAPI docs for all endpoints, structured for developer and AI consumption
5. Simulated Cloud Backend — mock PHP/MySQL cloud endpoint to demonstrate the full local-to-cloud sync lifecycle

## Pages
- Dashboard
- Orders
- Sync Monitor
- API Docs

## API Endpoints
- GET /api/orders
- GET /api/orders/:id
- POST /api/orders
- PUT /api/orders/:id
- POST /api/orders/:id/items
- PUT /api/orders/:id/close
- GET /api/sync/status
- POST /api/sync/trigger
- GET /api/sync/queue
- GET /api/devices
- POST /api/devices/register

## Data Models
### Order
Fields: id, deviceId, tableNumber, status, subtotal, tax, total, syncStatus, cloudId, createdAt, updatedAt

### OrderItem
Fields: id, orderId, menuItemName, quantity, unitPrice, modifiers, createdAt

### SyncQueue
Fields: id, entityType, entityId, action, payload, attempts, lastError, status, createdAt

### Device
Fields: id, name, deviceType, lastSeen, isOnline, registeredAt
