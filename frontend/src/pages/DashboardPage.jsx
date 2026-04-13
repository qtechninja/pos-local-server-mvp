import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingCart, RefreshCw, Wifi, WifiOff, DollarSign, AlertTriangle, Clock, Tablet } from 'lucide-react';
import { api } from '../lib/api';
import Card, { CardBody } from '../components/ui/Card';
import { StatusBadge } from '../components/ui/Badge';
import Loading from '../components/ui/Loading';
import ErrorState from '../components/ui/ErrorState';

function StatCard({ icon: Icon, label, value, subtext, color = 'primary' }) {
  const colors = {
    primary: 'bg-primary-50 text-primary-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    red: 'bg-red-50 text-red-600',
  };
  return (
    <Card>
      <CardBody>
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${colors[color]}`}>
            <Icon className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-gray-500">{label}</p>
            <p className="text-2xl font-bold text-gray-900">{value}</p>
            {subtext && <p className="text-xs text-gray-500">{subtext}</p>}
          </div>
        </div>
      </CardBody>
    </Card>
  );
}

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  async function fetchAll() {
    setLoading(true);
    setError(null);
    try {
      const [orderStats, syncStatus, devices, recentOrders] = await Promise.all([
        api.get('/orders/stats'),
        api.get('/sync/status'),
        api.get('/devices'),
        api.get('/orders?limit=5'),
      ]);
      setData({
        orders: orderStats.data,
        sync: syncStatus.data,
        devices: devices.data,
        recentOrders: recentOrders.data,
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { fetchAll(); }, []);

  if (loading) return <Loading message="Loading dashboard..." />;
  if (error) return <ErrorState message={error} onRetry={fetchAll} />;

  const { orders, sync, devices, recentOrders } = data;
  const onlineDevices = devices.filter(d => d.isOnline);

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-sm text-gray-500 mt-1">Real-time POS server overview</p>
        </div>
        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium ${
          sync.cloudConnected ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
        }`}>
          {sync.cloudConnected ? <Wifi className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />}
          Cloud {sync.cloudConnected ? 'Connected' : 'Offline'}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={ShoppingCart} label="Open Orders" value={orders.open} subtext={`${orders.total} total`} color="primary" />
        <StatCard icon={DollarSign} label="Revenue" value={`$${orders.revenue.toLocaleString()}`} subtext={`${orders.closed} closed orders`} color="emerald" />
        <StatCard icon={RefreshCw} label="Sync Queue" value={sync.queue.pending} subtext={`${sync.queue.failed} failed`} color={sync.queue.pending > 0 ? 'amber' : 'emerald'} />
        <StatCard icon={Tablet} label="Devices Online" value={`${onlineDevices.length}/${devices.length}`} color="primary" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">Recent Orders</h2>
            <Link to="/orders" className="text-sm text-primary-600 hover:text-primary-700 font-medium">View All</Link>
          </div>
          <div className="divide-y divide-gray-100">
            {recentOrders.slice(0, 5).map(order => (
              <Link key={order.id} to={`/orders/${order.id}`} className="flex items-center justify-between px-6 py-3 hover:bg-gray-50 transition-colors duration-150">
                <div className="flex items-center gap-3">
                  <div>
                    <p className="text-sm font-medium text-gray-900">Table {order.tableNumber || '—'}</p>
                    <p className="text-xs text-gray-500">{order.items?.length || 0} items</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium text-gray-900">${order.total.toFixed(2)}</span>
                  <StatusBadge status={order.status} />
                </div>
              </Link>
            ))}
          </div>
        </Card>

        <Card>
          <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">Connected Devices</h2>
            <Link to="/sync" className="text-sm text-primary-600 hover:text-primary-700 font-medium">Sync Monitor</Link>
          </div>
          <div className="divide-y divide-gray-100">
            {devices.map(device => (
              <div key={device.id} className="flex items-center justify-between px-6 py-3">
                <div className="flex items-center gap-3">
                  <div className={`w-2 h-2 rounded-full ${device.isOnline ? 'bg-emerald-500' : 'bg-gray-300'}`} />
                  <div>
                    <p className="text-sm font-medium text-gray-900">{device.name}</p>
                    <p className="text-xs text-gray-500">{device.deviceType}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs text-gray-500">
                    {device.isOnline ? 'Online' : 'Offline'}
                  </p>
                  <p className="text-xs text-gray-400 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {new Date(device.lastSeen).toLocaleTimeString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {(sync.queue.failed > 0 || orders.errored > 0) && (
        <Card className="border-amber-200 bg-amber-50">
          <CardBody>
            <div className="flex items-center gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0" />
              <div>
                <p className="text-sm font-medium text-amber-800">Sync Issues Detected</p>
                <p className="text-sm text-amber-700">
                  {sync.queue.failed} queue items failed, {orders.errored} orders have sync errors.{' '}
                  <Link to="/sync" className="underline font-medium">View Sync Monitor</Link>
                </p>
              </div>
            </div>
          </CardBody>
        </Card>
      )}
    </div>
  );
}
