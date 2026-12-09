import WinterSnowOverlay from './components/common/WinterSnowOverlay';
import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import GlobalLoadingOverlay from './components/common/GlobalLoadingOverlay';
import AdminLoginPage from './pages/admin/AdminLoginPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';

function RequireAdmin({ children }) {
  const token = sessionStorage.getItem('nuvaya_admin_jwt');
  if (!token) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <GlobalLoadingOverlay />
      <main style={{ minHeight: '100vh' }}>
        <WinterSnowOverlay />
      <Routes>
          <Route path="/login" element={<AdminLoginPage />} />
          <Route path="/admin/login" element={<Navigate to="/login" replace />} />
          <Route
            path="/"
            element={
              <RequireAdmin>
                <AdminDashboardPage />
              </RequireAdmin>
            }
          />
          <Route path="/admin" element={<Navigate to="/" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </BrowserRouter>
  );
}
