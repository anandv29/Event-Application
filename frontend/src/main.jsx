import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import { AuthProvider }  from './context/AuthContext';
import ProtectedRoute    from './components/guards/ProtectedRoute';
import RoleGuard         from './components/guards/RoleGuard';

import LoginPage            from './pages/LoginPage';
import RegisterPage         from './pages/RegisterPage';
import HomePage             from './pages/HomePage';
import EventsPage           from './pages/EventsPage';
import EventDetailPage      from './pages/EventDetailPage';
import CreateEventPage      from './pages/CreateEventPage';
import MyRegistrationsPage  from './pages/MyRegistrationsPage';
import ManagerDashboardPage from './pages/ManagerDashboardPage';

import './index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* ── Public ───────────────────────────────────────── */}
          <Route path="/login"    element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* ── Any authenticated user ────────────────────────── */}
          <Route path="/" element={
            <ProtectedRoute><HomePage /></ProtectedRoute>
          } />
          <Route path="/events" element={
            <ProtectedRoute><EventsPage /></ProtectedRoute>
          } />

          {/* ── Managers & Admins only — MUST be before /events/:id ── */}
          <Route path="/events/create" element={
            <RoleGuard allowedRoles={['manager', 'admin']}>
              <CreateEventPage />
            </RoleGuard>
          } />
          <Route path="/dashboard" element={
            <RoleGuard allowedRoles={['manager', 'admin']}>
              <ManagerDashboardPage />
            </RoleGuard>
          } />

          <Route path="/events/:id" element={
            <ProtectedRoute><EventDetailPage /></ProtectedRoute>
          } />
          <Route path="/my-registrations" element={
            <ProtectedRoute><MyRegistrationsPage /></ProtectedRoute>
          } />

          {/* ── Catch-all ─────────────────────────────────────── */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);
