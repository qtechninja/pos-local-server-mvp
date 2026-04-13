import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import OrdersPage from './pages/OrdersPage';
import OrderDetailPage from './pages/OrderDetailPage';
import SyncMonitorPage from './pages/SyncMonitorPage';
import ApiDocsPage from './pages/ApiDocsPage';

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/orders" element={<OrdersPage />} />
        <Route path="/orders/:id" element={<OrderDetailPage />} />
        <Route path="/sync" element={<SyncMonitorPage />} />
        <Route path="/api-docs" element={<ApiDocsPage />} />
      </Routes>
    </Layout>
  );
}
