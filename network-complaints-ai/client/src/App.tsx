import { Route, Routes } from 'react-router-dom';
import PublicLayout from './components/PublicLayout';
import Home from './pages/Home';
import NewReport from './pages/NewReport';
import Success from './pages/Success';
import NotFound from './pages/NotFound';
import { AdminProvider } from './admin/AdminContext';
import AdminLayout from './admin/AdminLayout';
import Login from './admin/Login';
import Dashboard from './admin/Dashboard';
import Reports from './admin/Reports';
import ReportDetailPage from './admin/ReportDetail';
import Settings from './admin/Settings';

export default function App() {
  return (
    <AdminProvider>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<Home />} />
          <Route path="report/new" element={<NewReport />} />
          <Route path="report/success" element={<Success />} />
        </Route>
        <Route path="admin/login" element={<Login />} />
        <Route path="admin" element={<AdminLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="reports" element={<Reports />} />
          <Route path="reports/:id" element={<ReportDetailPage />} />
          <Route path="settings" element={<Settings />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </AdminProvider>
  );
}
