import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, ShoppingCart } from 'lucide-react';
import { api } from '../lib/api';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Input, { Select } from '../components/ui/Input';
import { StatusBadge } from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import Loading from '../components/ui/Loading';
import ErrorState from '../components/ui/ErrorState';
import EmptyState from '../components/ui/EmptyState';
import ToastContainer from '../components/ui/Toast';
import { useToast } from '../hooks/useToast';

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [devices, setDevices] = useState([]);
  const [form, setForm] = useState({ deviceId: '', tableNumber: '' });
  const [formErrors, setFormErrors] = useState({});
  const { toasts, addToast, removeToast } = useToast();

  async function fetchOrders() {
    setLoading(true);
    setError(null);
    try {
      const params = statusFilter ? `?status=${statusFilter}` : '';
      const [ordersRes, devicesRes] = await Promise.all([
        api.get(`/orders${params}`),
        api.get('/devices'),
      ]);
      setOrders(ordersRes.data);
      setDevices(devicesRes.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { fetchOrders(); }, [statusFilter]);

  async function handleCreate(e) {
    e.preventDefault();
    const errors = {};
    if (!form.deviceId) errors.deviceId = 'Select a device';
    if (!form.tableNumber) errors.tableNumber = 'Enter a table number';
    if (Object.keys(errors).length) { setFormErrors(errors); return; }

    setCreating(true);
    try {
      await api.post('/orders', {
        deviceId: form.deviceId,
        tableNumber: parseInt(form.tableNumber),
      });
      addToast('Order created successfully');
      setShowCreate(false);
      setForm({ deviceId: '', tableNumber: '' });
      setFormErrors({});
      fetchOrders();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setCreating(false);
    }
  }

  const filtered = orders.filter(o => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      (o.tableNumber && String(o.tableNumber).includes(q)) ||
      o.id.toLowerCase().includes(q) ||
      o.status.toLowerCase().includes(q)
    );
  });

  if (loading) return <Loading message="Loading orders..." />;
  if (error) return <ErrorState message={error} onRetry={fetchOrders} />;

  return (
    <div className="space-y-6">
      <ToastContainer toasts={toasts} onRemove={removeToast} />

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Orders</h1>
          <p className="text-sm text-gray-500 mt-1">{orders.length} total orders</p>
        </div>
        <Button onClick={() => setShowCreate(true)}>
          <Plus className="w-4 h-4 mr-2" /> New Order
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            className="input-field pl-10"
            placeholder="Search by table, ID, or status..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <Select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="sm:w-40">
          <option value="">All Status</option>
          <option value="open">Open</option>
          <option value="closed">Closed</option>
          <option value="void">Void</option>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={ShoppingCart}
            title="No orders found"
            message={search || statusFilter ? 'Try adjusting your filters' : 'Create your first order to get started'}
            action={!search && !statusFilter ? 'New Order' : undefined}
            onAction={!search && !statusFilter ? () => setShowCreate(true) : undefined}
          />
        </Card>
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-6 py-3">Table</th>
                  <th className="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-6 py-3">Items</th>
                  <th className="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-6 py-3">Total</th>
                  <th className="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-6 py-3">Status</th>
                  <th className="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-6 py-3">Sync</th>
                  <th className="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-6 py-3">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map(order => (
                  <tr key={order.id} className="hover:bg-gray-50 transition-colors duration-150">
                    <td className="px-6 py-4">
                      <Link to={`/orders/${order.id}`} className="text-sm font-medium text-primary-600 hover:text-primary-700">
                        Table {order.tableNumber || '—'}
                      </Link>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">{order.items?.length || 0}</td>
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">${order.total.toFixed(2)}</td>
                    <td className="px-6 py-4"><StatusBadge status={order.status} /></td>
                    <td className="px-6 py-4"><StatusBadge status={order.syncStatus} /></td>
                    <td className="px-6 py-4 text-sm text-gray-500">{new Date(order.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="New Order">
        <form onSubmit={handleCreate} className="space-y-4">
          <Select
            label="Device"
            value={form.deviceId}
            onChange={e => { setForm(f => ({ ...f, deviceId: e.target.value })); setFormErrors(fe => ({ ...fe, deviceId: undefined })); }}
            error={formErrors.deviceId}
          >
            <option value="">Select a device...</option>
            {devices.filter(d => d.isOnline).map(d => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </Select>
          <Input
            label="Table Number"
            type="number"
            min="1"
            value={form.tableNumber}
            onChange={e => { setForm(f => ({ ...f, tableNumber: e.target.value })); setFormErrors(fe => ({ ...fe, tableNumber: undefined })); }}
            error={formErrors.tableNumber}
            placeholder="e.g. 5"
          />
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" type="button" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button type="submit" loading={creating}>Create Order</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
