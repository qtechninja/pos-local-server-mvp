import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, XCircle, CheckCircle } from 'lucide-react';
import { api } from '../lib/api';
import Card, { CardBody } from '../components/ui/Card';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import { StatusBadge } from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import Loading from '../components/ui/Loading';
import ErrorState from '../components/ui/ErrorState';
import ToastContainer from '../components/ui/Toast';
import { useToast } from '../hooks/useToast';

export default function OrderDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showAddItem, setShowAddItem] = useState(false);
  const [addingItem, setAddingItem] = useState(false);
  const [closing, setClosing] = useState(false);
  const [voiding, setVoiding] = useState(false);
  const [itemForm, setItemForm] = useState({ menuItemName: '', quantity: '1', unitPrice: '' });
  const [itemErrors, setItemErrors] = useState({});
  const { toasts, addToast, removeToast } = useToast();

  async function fetchOrder() {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(`/orders/${id}`);
      setOrder(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { fetchOrder(); }, [id]);

  async function handleAddItem(e) {
    e.preventDefault();
    const errors = {};
    if (!itemForm.menuItemName.trim()) errors.menuItemName = 'Item name is required';
    if (!itemForm.unitPrice || parseFloat(itemForm.unitPrice) <= 0) errors.unitPrice = 'Price must be greater than 0';
    if (Object.keys(errors).length) { setItemErrors(errors); return; }

    setAddingItem(true);
    try {
      const res = await api.post(`/orders/${id}/items`, {
        menuItemName: itemForm.menuItemName.trim(),
        quantity: parseInt(itemForm.quantity) || 1,
        unitPrice: parseFloat(itemForm.unitPrice),
      });
      setOrder(res.data);
      setShowAddItem(false);
      setItemForm({ menuItemName: '', quantity: '1', unitPrice: '' });
      setItemErrors({});
      addToast('Item added successfully');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setAddingItem(false);
    }
  }

  async function handleClose() {
    setClosing(true);
    try {
      const res = await api.put(`/orders/${id}/close`);
      setOrder(res.data);
      addToast('Order closed');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setClosing(false);
    }
  }

  async function handleVoid() {
    setVoiding(true);
    try {
      const res = await api.put(`/orders/${id}`, { status: 'void' });
      setOrder(res.data);
      addToast('Order voided');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setVoiding(false);
    }
  }

  if (loading) return <Loading message="Loading order..." />;
  if (error) return <ErrorState message={error} onRetry={fetchOrder} />;
  if (!order) return <ErrorState message="Order not found" />;

  const isOpen = order.status === 'open';

  return (
    <div className="space-y-6">
      <ToastContainer toasts={toasts} onRemove={removeToast} />

      <div>
        <Link to="/orders" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-4 transition-colors duration-150">
          <ArrowLeft className="w-4 h-4" /> Back to Orders
        </Link>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Table {order.tableNumber || '—'}</h1>
            <p className="text-sm text-gray-500 mt-1">Order {order.id.slice(0, 8)}...</p>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status={order.status} />
            <StatusBadge status={order.syncStatus} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardBody>
            <p className="text-xs text-gray-500">Subtotal</p>
            <p className="text-xl font-bold text-gray-900">${order.subtotal.toFixed(2)}</p>
          </CardBody>
        </Card>
        <Card>
          <CardBody>
            <p className="text-xs text-gray-500">Tax (8.5%)</p>
            <p className="text-xl font-bold text-gray-900">${order.tax.toFixed(2)}</p>
          </CardBody>
        </Card>
        <Card>
          <CardBody>
            <p className="text-xs text-gray-500">Total</p>
            <p className="text-xl font-bold text-emerald-600">${order.total.toFixed(2)}</p>
          </CardBody>
        </Card>
      </div>

      <Card>
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">Items ({order.items.length})</h2>
          {isOpen && (
            <Button variant="secondary" onClick={() => setShowAddItem(true)}>
              <Plus className="w-4 h-4 mr-1" /> Add Item
            </Button>
          )}
        </div>
        {order.items.length === 0 ? (
          <div className="px-6 py-8 text-center text-sm text-gray-500">
            No items yet. Add items to this order.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-6 py-3">Item</th>
                  <th className="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-6 py-3">Qty</th>
                  <th className="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-6 py-3">Price</th>
                  <th className="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-6 py-3">Subtotal</th>
                  <th className="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-6 py-3">Modifiers</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {order.items.map(item => (
                  <tr key={item.id} className="hover:bg-gray-50 transition-colors duration-150">
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">{item.menuItemName}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{item.quantity}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">${item.unitPrice.toFixed(2)}</td>
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">${(item.quantity * item.unitPrice).toFixed(2)}</td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      {item.modifiers.length > 0 ? item.modifiers.join(', ') : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card>
        <CardBody>
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Order Details</h2>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-gray-500">Device ID</dt>
              <dd className="text-gray-900 font-mono text-xs mt-0.5">{order.deviceId}</dd>
            </div>
            <div>
              <dt className="text-gray-500">Cloud ID</dt>
              <dd className="text-gray-900 font-mono text-xs mt-0.5">{order.cloudId || 'Not synced'}</dd>
            </div>
            <div>
              <dt className="text-gray-500">Created</dt>
              <dd className="text-gray-900 mt-0.5">{new Date(order.createdAt).toLocaleString()}</dd>
            </div>
            <div>
              <dt className="text-gray-500">Updated</dt>
              <dd className="text-gray-900 mt-0.5">{new Date(order.updatedAt).toLocaleString()}</dd>
            </div>
          </dl>
        </CardBody>
      </Card>

      {isOpen && (
        <div className="flex items-center gap-3">
          <Button onClick={handleClose} loading={closing}>
            <CheckCircle className="w-4 h-4 mr-2" /> Close Order
          </Button>
          <Button variant="danger" onClick={handleVoid} loading={voiding}>
            <XCircle className="w-4 h-4 mr-2" /> Void Order
          </Button>
        </div>
      )}

      <Modal open={showAddItem} onClose={() => setShowAddItem(false)} title="Add Item">
        <form onSubmit={handleAddItem} className="space-y-4">
          <Input
            label="Menu Item Name"
            value={itemForm.menuItemName}
            onChange={e => { setItemForm(f => ({ ...f, menuItemName: e.target.value })); setItemErrors(ie => ({ ...ie, menuItemName: undefined })); }}
            error={itemErrors.menuItemName}
            placeholder="e.g. Classic Burger"
          />
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Quantity"
              type="number"
              min="1"
              value={itemForm.quantity}
              onChange={e => setItemForm(f => ({ ...f, quantity: e.target.value }))}
            />
            <Input
              label="Unit Price"
              type="number"
              step="0.01"
              min="0"
              value={itemForm.unitPrice}
              onChange={e => { setItemForm(f => ({ ...f, unitPrice: e.target.value })); setItemErrors(ie => ({ ...ie, unitPrice: undefined })); }}
              error={itemErrors.unitPrice}
              placeholder="0.00"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" type="button" onClick={() => setShowAddItem(false)}>Cancel</Button>
            <Button type="submit" loading={addingItem}>Add Item</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
