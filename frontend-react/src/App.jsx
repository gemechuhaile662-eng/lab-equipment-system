import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './auth/AuthContext';
import ProtectedRoute from './auth/ProtectedRoute';
import AppLayout from './layout/AppLayout';

import Home from './pages/Home';
import Dashboard from './pages/Dashboard';
import Equipment from './pages/Equipment';
import Components from './pages/Components';
import Laboratories from './pages/Laboratories';
import Stock from './pages/Stock';
import Borrowing from './pages/Borrowing';
import Maintenance from './pages/Maintenance';
import Suppliers from './pages/Suppliers';
import Reports from './pages/Reports';
import Settings from './pages/Settings';
import Users from './pages/Users';
import ActivityLogs from './pages/ActivityLogs';
import ScanQR from './pages/ScanQR';
import AIImageScanner from './pages/AIImageScanner';
import Forbidden from './pages/Forbidden';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/403" element={<Forbidden />} />

          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route element={<ProtectedRoute permission="dashboard:view" />}>
                <Route path="/dashboard" element={<Dashboard />} />
              </Route>
              <Route element={<ProtectedRoute permission="equipment:view" />}>
                <Route path="/equipment" element={<Equipment />} />
              </Route>
              <Route element={<ProtectedRoute permission="components:view" />}>
                <Route path="/components" element={<Components />} />
              </Route>
              <Route element={<ProtectedRoute permission="labs:view" />}>
                <Route path="/laboratories" element={<Laboratories />} />
              </Route>
              <Route element={<ProtectedRoute permission="stock:view" />}>
                <Route path="/stock" element={<Stock />} />
              </Route>
              <Route element={<ProtectedRoute permission="borrowing:view" />}>
                <Route path="/borrowing" element={<Borrowing />} />
              </Route>
              <Route element={<ProtectedRoute permission="maintenance:view" />}>
                <Route path="/maintenance" element={<Maintenance />} />
              </Route>
              <Route element={<ProtectedRoute permission="suppliers:view" />}>
                <Route path="/suppliers" element={<Suppliers />} />
              </Route>
              <Route element={<ProtectedRoute permission="reports:view" />}>
                <Route path="/reports" element={<Reports />} />
              </Route>
              <Route element={<ProtectedRoute permission="settings:manage" />}>
                <Route path="/settings" element={<Settings />} />
              </Route>
              <Route element={<ProtectedRoute permission="users:view" />}>
                <Route path="/users" element={<Users />} />
              </Route>
              <Route element={<ProtectedRoute permission="activity:view" />}>
                <Route path="/activity" element={<ActivityLogs />} />
              </Route>
              <Route path="/scan" element={<ScanQR />} />
              <Route path="/ai-scan" element={<AIImageScanner />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
