import { useState } from 'react';
import { ChevronDown, ChevronRight, Copy, Check, Play } from 'lucide-react';
import Card, { CardBody } from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import ToastContainer from '../components/ui/Toast';
import { useToast } from '../hooks/useToast';
import { api } from '../lib/api';

const methodColors = {
  GET: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  POST: 'bg-primary-50 text-primary-700 border-primary-200',
  PUT: 'bg-amber-50 text-amber-700 border-amber-200',
  DELETE: 'bg-red-50 text-red-700 border-red-200',
};

const endpoints = [
  {
    group: 'Orders',
    items: [
      {
        method: 'GET', path: '/api/orders', description: 'List all orders',
        params: 'Query: status (open|closed|void), syncStatus, limit, offset',
        response: '{ data: Order[] }',
      },
      {
        method: 'GET', path: '/api/orders/stats', description: 'Get order statistics',
        response: '{ data: { total, open, closed, synced, pending, errored, revenue } }',
      },
      {
        method: 'GET', path: '/api/orders/:id', description: 'Get single order with items',
        response: '{ data: Order }',
      },
      {
        method: 'POST', path: '/api/orders', description: 'Create a new order',
        body: '{ deviceId: string, tableNumber?: number, items?: [{menuItemName, quantity, unitPrice, modifiers?}] }',
        response: '{ data: Order }',
      },
      {
        method: 'PUT', path: '/api/orders/:id', description: 'Update an order',
        body: '{ tableNumber?: number, status?: "open"|"closed"|"void" }',
        response: '{ data: Order }',
      },
      {
        method: 'POST', path: '/api/orders/:id/items', description: 'Add item to order',
        body: '{ menuItemName: string, quantity?: number, unitPrice: number, modifiers?: string[] }',
        response: '{ data: Order }',
      },
      {
        method: 'PUT', path: '/api/orders/:id/close', description: 'Close an order',
        response: '{ data: Order }',
      },
    ],
  },
  {
    group: 'Sync',
    items: [
      {
        method: 'GET', path: '/api/sync/status', description: 'Get sync engine status',
        response: '{ data: { cloudConnected, lastSyncAt, queue: {...}, orders: {...} } }',
      },
      {
        method: 'POST', path: '/api/sync/trigger', description: 'Trigger manual sync of pending items',
        response: '{ data: { processed, synced, failed, cloudOnline } }',
      },
      {
        method: 'GET', path: '/api/sync/queue', description: 'List sync queue items',
        params: 'Query: status (pending|synced|failed)',
        response: '{ data: SyncQueueItem[] }',
      },
      {
        method: 'POST', path: '/api/sync/queue/:id/retry', description: 'Retry a failed sync item',
        response: '{ data: SyncQueueItem }',
      },
      {
        method: 'POST', path: '/api/sync/cloud/toggle', description: 'Toggle simulated cloud connectivity',
        response: '{ data: { cloudOnline: boolean } }',
      },
    ],
  },
  {
    group: 'Devices',
    items: [
      {
        method: 'GET', path: '/api/devices', description: 'List all registered devices',
        response: '{ data: Device[] }',
      },
      {
        method: 'GET', path: '/api/devices/stats', description: 'Get device statistics',
        response: '{ data: { total, online, offline, types } }',
      },
      {
        method: 'POST', path: '/api/devices/register', description: 'Register a new device',
        body: '{ name: string, deviceType?: "ipad"|"kds"|"terminal"|"printer" }',
        response: '{ data: Device }',
      },
      {
        method: 'POST', path: '/api/devices/:id/heartbeat', description: 'Send device heartbeat',
        response: '{ data: Device }',
      },
    ],
  },
  {
    group: 'System',
    items: [
      {
        method: 'GET', path: '/api/health', description: 'Health check endpoint',
        response: '{ status: "ok", timestamp: string }',
      },
    ],
  },
];

function EndpointRow({ endpoint }) {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  const [trying, setTrying] = useState(false);
  const [result, setResult] = useState(null);

  function handleCopy() {
    navigator.clipboard.writeText(`curl ${endpoint.path}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleTry() {
    if (endpoint.method !== 'GET') return;
    setTrying(true);
    setResult(null);
    try {
      const path = endpoint.path.replace('/api', '');
      const res = await api.get(path);
      setResult({ ok: true, data: res });
    } catch (err) {
      setResult({ ok: false, error: err.message });
    } finally {
      setTrying(false);
    }
  }

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition-colors duration-150 text-left"
      >
        {expanded ? <ChevronDown className="w-4 h-4 text-gray-400 flex-shrink-0" /> : <ChevronRight className="w-4 h-4 text-gray-400 flex-shrink-0" />}
        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-bold border ${methodColors[endpoint.method]}`}>
          {endpoint.method}
        </span>
        <code className="text-sm font-mono text-gray-700 flex-1">{endpoint.path}</code>
        <span className="text-sm text-gray-500 hidden sm:inline">{endpoint.description}</span>
      </button>
      {expanded && (
        <div className="px-4 pb-4 border-t border-gray-100 bg-gray-50 space-y-3 pt-3">
          <p className="text-sm text-gray-700">{endpoint.description}</p>
          {endpoint.params && (
            <div>
              <p className="text-xs font-medium text-gray-500 mb-1">Parameters</p>
              <code className="text-xs text-gray-700 bg-white px-2 py-1 rounded border border-gray-200 block">{endpoint.params}</code>
            </div>
          )}
          {endpoint.body && (
            <div>
              <p className="text-xs font-medium text-gray-500 mb-1">Request Body</p>
              <pre className="text-xs text-gray-700 bg-white px-3 py-2 rounded border border-gray-200 overflow-x-auto">{endpoint.body}</pre>
            </div>
          )}
          <div>
            <p className="text-xs font-medium text-gray-500 mb-1">Response</p>
            <pre className="text-xs text-gray-700 bg-white px-3 py-2 rounded border border-gray-200 overflow-x-auto">{endpoint.response}</pre>
          </div>
          <div className="flex items-center gap-2 pt-1">
            <button
              onClick={handleCopy}
              className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700 transition-colors duration-150"
            >
              {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              {copied ? 'Copied' : 'Copy curl'}
            </button>
            {endpoint.method === 'GET' && !endpoint.path.includes(':') && (
              <button
                onClick={handleTry}
                disabled={trying}
                className="inline-flex items-center gap-1 text-xs text-primary-600 hover:text-primary-700 transition-colors duration-150"
              >
                <Play className="w-3 h-3" />
                {trying ? 'Loading...' : 'Try it'}
              </button>
            )}
          </div>
          {result && (
            <div className={`rounded border px-3 py-2 text-xs overflow-x-auto max-h-48 ${
              result.ok ? 'bg-emerald-50 border-emerald-200' : 'bg-red-50 border-red-200'
            }`}>
              <pre className="whitespace-pre-wrap">{result.ok ? JSON.stringify(result.data, null, 2) : result.error}</pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function ApiDocsPage() {
  const { toasts, addToast, removeToast } = useToast();

  return (
    <div className="space-y-8">
      <ToastContainer toasts={toasts} onRemove={removeToast} />

      <div>
        <h1 className="text-2xl font-bold text-gray-900">API Documentation</h1>
        <p className="text-sm text-gray-500 mt-1">Interactive reference for all POS Local Server endpoints</p>
      </div>

      <Card>
        <CardBody>
          <h2 className="text-sm font-semibold text-gray-900 mb-2">Base URL</h2>
          <code className="text-sm bg-gray-100 px-3 py-1.5 rounded text-gray-700 font-mono">
            {window.location.origin}/api
          </code>
          <p className="text-xs text-gray-500 mt-3">
            All responses follow the format: <code className="bg-gray-100 px-1 rounded">{'{ data: ... }'}</code> for success,{' '}
            <code className="bg-gray-100 px-1 rounded">{'{ error: "..." }'}</code> for errors.
          </p>
        </CardBody>
      </Card>

      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-gray-900 mb-2">Data Models</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card>
            <CardBody>
              <h3 className="text-sm font-semibold text-gray-900 mb-2">Order</h3>
              <pre className="text-xs text-gray-600 whitespace-pre-wrap">{`{
  id: string (UUID)
  deviceId: string
  tableNumber: number | null
  status: "open" | "closed" | "void"
  subtotal: number
  tax: number
  total: number
  syncStatus: "pending" | "synced" | "error"
  cloudId: string | null
  items: OrderItem[]
  createdAt: string
  updatedAt: string
}`}</pre>
            </CardBody>
          </Card>
          <Card>
            <CardBody>
              <h3 className="text-sm font-semibold text-gray-900 mb-2">OrderItem</h3>
              <pre className="text-xs text-gray-600 whitespace-pre-wrap">{`{
  id: string (UUID)
  orderId: string
  menuItemName: string
  quantity: number
  unitPrice: number
  modifiers: string[]
  createdAt: string
}`}</pre>
            </CardBody>
          </Card>
          <Card>
            <CardBody>
              <h3 className="text-sm font-semibold text-gray-900 mb-2">SyncQueueItem</h3>
              <pre className="text-xs text-gray-600 whitespace-pre-wrap">{`{
  id: number
  entityType: string
  entityId: string
  action: string
  payload: string (JSON)
  attempts: number
  lastError: string | null
  status: "pending" | "synced" | "failed"
  createdAt: string
}`}</pre>
            </CardBody>
          </Card>
          <Card>
            <CardBody>
              <h3 className="text-sm font-semibold text-gray-900 mb-2">Device</h3>
              <pre className="text-xs text-gray-600 whitespace-pre-wrap">{`{
  id: string (UUID)
  name: string
  deviceType: "ipad" | "kds" | "terminal" | "printer"
  lastSeen: string
  isOnline: number (0 | 1)
  registeredAt: string
}`}</pre>
            </CardBody>
          </Card>
        </div>
      </div>

      {endpoints.map(group => (
        <div key={group.group}>
          <h2 className="text-lg font-semibold text-gray-900 mb-3">{group.group}</h2>
          <div className="space-y-2">
            {group.items.map(endpoint => (
              <EndpointRow key={`${endpoint.method}-${endpoint.path}`} endpoint={endpoint} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
