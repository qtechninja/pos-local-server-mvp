import { useState, useEffect } from 'react';
import { RefreshCw, Wifi, WifiOff, Play, RotateCw, AlertTriangle, CheckCircle, Clock } from 'lucide-react';
import { api } from '../lib/api';
import Card, { CardBody } from '../components/ui/Card';
import Button from '../components/ui/Button';
import { StatusBadge } from '../components/ui/Badge';
import Badge from '../components/ui/Badge';
import Loading from '../components/ui/Loading';
import ErrorState from '../components/ui/ErrorState';
import EmptyState from '../components/ui/EmptyState';
import ToastContainer from '../components/ui/Toast';
import { useToast } from '../hooks/useToast';

export default function SyncMonitorPage() {
  const [syncStatus, setSyncStatus] = useState(null);
  const [queue, setQueue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [syncing, setSyncing] = useState(false);
  const [toggling, setToggling] = useState(false);
  const { toasts, addToast, removeToast } = useToast();

  async function fetchAll() {
    setLoading(true);
    setError(null);
    try {
      const [statusRes, queueRes] = await Promise.all([
        api.get('/sync/status'),
        api.get('/sync/queue'),
      ]);
      setSyncStatus(statusRes.data);
      setQueue(queueRes.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { fetchAll(); }, []);

  async function handleTriggerSync() {
    setSyncing(true);
    try {
      const res = await api.post('/sync/trigger');
      addToast(`Sync complete: ${res.data.synced} synced, ${res.data.failed} failed`);
      fetchAll();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSyncing(false);
    }
  }

  async function handleToggleCloud() {
    setToggling(true);
    try {
      const res = await api.post('/sync/cloud/toggle');
      addToast(`Cloud is now ${res.data.cloudOnline ? 'online' : 'offline'}`, res.data.cloudOnline ? 'success' : 'warning');
      fetchAll();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setToggling(false);
    }
  }

  async function handleRetry(itemId) {
    try {
      await api.post(`/sync/queue/${itemId}/retry`);
      addToast('Item queued for retry');
      fetchAll();
    } catch (err) {
      addToast(err.message, 'error');
    }
  }

  if (loading) return <Loading message="Loading sync status..." />;
  if (error) return <ErrorState message={error} onRetry={fetchAll} />;

  const pending = queue.filter(q => q.status === 'pending');
  const failed = queue.filter(q => q.status === 'failed');
  const synced = queue.filter(q => q.status === 'synced');

  return (
    <div className="space-y-6">
      <ToastContainer toasts={toasts} onRemove={removeToast} />

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Sync Monitor</h1>
          <p className="text-sm text-gray-500 mt-1">Manage offline queue and cloud synchronization</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" onClick={handleToggleCloud} loading={toggling}>
            {syncStatus.cloudConnected ? <WifiOff className="w-4 h-4 mr-2" /> : <Wifi className="w-4 h-4 mr-2" />}
            {syncStatus.cloudConnected ? 'Simulate Offline' : 'Reconnect'}
          </Button>
          <Button onClick={handleTriggerSync} loading={syncing}>
            <Play className="w-4 h-4 mr-2" /> Trigger Sync
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardBody>
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                syncStatus.cloudConnected ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'
              }`}>
                {syncStatus.cloudConnected ? <Wifi className="w-5 h-5" /> : <WifiOff className="w-5 h-5" />}
              </div>
              <div>
                <p className="text-xs text-gray-500">Cloud Status</p>
                <p className={`text-sm font-semibold ${syncStatus.cloudConnected ? 'text-emerald-700' : 'text-red-700'}`}>
                  {syncStatus.cloudConnected ? 'Connected' : 'Offline'}
                </p>
              </div>
            </div>
          </CardBody>
        </Card>
        <Card>
          <CardBody>
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                pending.length > 0 ? 'bg-amber-50 text-amber-600' : 'bg-emerald-50 text-emerald-600'
              }`}>
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-gray-500">Pending</p>
                <p className="text-2xl font-bold text-gray-900">{pending.length}</p>
              </div>
            </div>
          </CardBody>
        </Card>
        <Card>
          <CardBody>
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                failed.length > 0 ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-600'
              }`}>
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-gray-500">Failed</p>
                <p className="text-2xl font-bold text-gray-900">{failed.length}</p>
              </div>
            </div>
          </CardBody>
        </Card>
        <Card>
          <CardBody>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-emerald-50 text-emerald-600">
                <CheckCircle className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-gray-500">Synced</p>
                <p className="text-2xl font-bold text-gray-900">{synced.length}</p>
              </div>
            </div>
          </CardBody>
        </Card>
      </div>

      {failed.length > 0 && (
        <Card className="border-red-200">
          <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between bg-red-50 rounded-t-xl">
            <h2 className="text-lg font-semibold text-red-800">Failed Items</h2>
            <Badge variant="danger">{failed.length}</Badge>
          </div>
          <div className="divide-y divide-gray-100">
            {failed.map(item => (
              <div key={item.id} className="flex items-center justify-between px-6 py-4">
                <div className="flex-1 min-w-0 mr-4">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-sm font-medium text-gray-900 capitalize">{item.entityType}</span>
                    <span className="text-xs text-gray-500">#{item.id}</span>
                    <Badge variant="gray">{item.action}</Badge>
                  </div>
                  <p className="text-xs text-red-600 truncate">{item.lastError}</p>
                  <p className="text-xs text-gray-400">Attempts: {item.attempts}</p>
                </div>
                <Button variant="secondary" onClick={() => handleRetry(item.id)}>
                  <RotateCw className="w-4 h-4 mr-1" /> Retry
                </Button>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card>
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">Queue History</h2>
          <p className="text-sm text-gray-500">{queue.length} total items</p>
        </div>
        {queue.length === 0 ? (
          <EmptyState icon={RefreshCw} title="Queue is empty" message="All items have been processed" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-6 py-3">ID</th>
                  <th className="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-6 py-3">Type</th>
                  <th className="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-6 py-3">Action</th>
                  <th className="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-6 py-3">Status</th>
                  <th className="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-6 py-3">Attempts</th>
                  <th className="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-6 py-3">Error</th>
                  <th className="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-6 py-3">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {queue.map(item => (
                  <tr key={item.id} className="hover:bg-gray-50 transition-colors duration-150">
                    <td className="px-6 py-3 text-sm text-gray-900 font-mono">#{item.id}</td>
                    <td className="px-6 py-3 text-sm text-gray-600 capitalize">{item.entityType}</td>
                    <td className="px-6 py-3"><Badge variant="gray">{item.action}</Badge></td>
                    <td className="px-6 py-3"><StatusBadge status={item.status} /></td>
                    <td className="px-6 py-3 text-sm text-gray-600">{item.attempts}</td>
                    <td className="px-6 py-3 text-xs text-red-600 max-w-xs truncate">{item.lastError || '—'}</td>
                    <td className="px-6 py-3 text-sm text-gray-500">{new Date(item.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
