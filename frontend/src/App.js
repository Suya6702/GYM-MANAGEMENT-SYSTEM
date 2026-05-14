import React, { useState, useEffect, createContext, useContext } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import '@/App.css';
import api from '@/lib/api';
import Layout from '@/components/Layout';
import LoginPage from '@/pages/LoginPage';
import DashboardPage from '@/pages/DashboardPage';
import MembersPage from '@/pages/MembersPage';
import MemberDetailPage from '@/pages/MemberDetailPage';
import ExpensesPage from '@/pages/ExpensesPage';
import CashFlowPage from '@/pages/CashFlowPage';
import StaffPage from '@/pages/StaffPage';
import StaffDetailPage from '@/pages/StaffDetailPage';
import BodyProgressPage from '@/pages/BodyProgressPage';
import PaymentsPage from '@/pages/PaymentsPage';
import NotificationsPage from '@/pages/NotificationsPage';
import SettingsPage from '@/pages/SettingsPage';
import AdCampaignsPage from '@/pages/AdCampaignsPage';
import ReferralsPage from '@/pages/ReferralsPage';
import MemberAttendancePage from '@/pages/MemberAttendancePage';
import { Toaster } from '@/components/ui/sonner';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

// Phase 4: Permission helpers
export function hasPermission(user, perm) {
  if (!user) return false;
  if (user.role === 'owner') return true;
  const perms = user.permissions || [];
  return perms.includes(perm);
}

// Map sidebar paths to required permission (used for route guards + nav filtering)
export const PATH_PERMISSIONS = {
  '/dashboard': 'dashboard.view',
  '/members': 'members.view',
  '/check-in': 'attendance.mark',
  '/expenses': 'expenses.view',
  '/cash-flow': 'reports.view',
  '/staff': 'staff.view',
  '/body-progress': 'progress.view',
  '/payments': 'payments.view',
  '/ad-campaigns': 'reports.view',
  '/referrals': 'members.view',
  '/notifications': 'members.view',
  '/settings': 'settings.theme',
};

// Role-permissions matrix — which routes each role can access (legacy fallback)
export const ROLE_ROUTES = {
  owner: ['*'],
  manager: ['/dashboard', '/members', '/members/:id', '/expenses', '/cash-flow', '/staff', '/staff/:id', '/body-progress', '/payments', '/check-in', '/ad-campaigns', '/referrals', '/notifications', '/settings'],
  trainer: ['/dashboard', '/members', '/members/:id', '/body-progress', '/notifications', '/check-in'],
  front_desk: ['/dashboard', '/members', '/members/:id', '/payments', '/check-in', '/notifications', '/referrals'],
};

function canAccess(user, path) {
  if (!user) return false;
  if (user.role === 'owner') return true;
  // Phase 4 — permission-based first
  const required = PATH_PERMISSIONS[path];
  if (required && (user.permissions || []).includes(required)) return true;
  // Legacy role-based fallback (only if user has no permissions array set)
  if (!user.permissions || user.permissions.length === 0) {
    const allowed = ROLE_ROUTES[user.role] || [];
    if (allowed.includes('*')) return true;
    return allowed.some((p) => p === path || path.startsWith(p + '/'));
  }
  // Dynamic detail routes — check the base path's permission
  const base = path.split('/').slice(0, 2).join('/');
  const baseReq = PATH_PERMISSIONS[base];
  if (baseReq && (user.permissions || []).includes(baseReq)) return true;
  return false;
}

// Hex to HSL converter for dynamic theme
function hexToHSL(hex) {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h, s, l = (max + min) / 2;
  if (max === min) { h = s = 0; } else {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      default: h = ((r - g) / d + 4) / 6; break;
    }
  }
  return `${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}

function applyDynamicTheme(theme) {
  if (!theme) return;
  const root = document.documentElement;
  if (theme.primary_color) {
    const hsl = hexToHSL(theme.primary_color);
    root.style.setProperty('--primary', hsl);
    root.style.setProperty('--ring', hsl);
    root.style.setProperty('--accent', hsl);
    root.style.setProperty('--chart-1', hsl);
    root.style.setProperty('--brand', theme.primary_color);
  }
  if (theme.accent_color) {
    root.style.setProperty('--chart-2', hexToHSL(theme.accent_color));
    root.style.setProperty('--info', hexToHSL(theme.accent_color));
    root.style.setProperty('--brand-accent', theme.accent_color);
  }
  if (theme.sidebar_color) root.style.setProperty('--sidebar-bg', theme.sidebar_color);
  if (theme.sidebar_text_color) root.style.setProperty('--sidebar-text', theme.sidebar_text_color);
  if (theme.background_color) root.style.setProperty('--app-bg', theme.background_color);
  if (theme.text_color) root.style.setProperty('--app-text', theme.text_color);
  if (theme.font_family) root.style.setProperty('--font-body', theme.font_family);
  if (theme.overlay_opacity != null) root.style.setProperty('--bg-overlay-opacity', theme.overlay_opacity);
  if (theme.overlay_blur != null) root.style.setProperty('--bg-overlay-blur', `${theme.overlay_blur}px`);
  // Backgrounds — prefix with backend URL if relative
  const backendUrl = process.env.REACT_APP_BACKEND_URL || '';
  const absUrl = (u) => (u && u.startsWith('/') ? `${backendUrl}${u}` : u);
  root.style.setProperty('--dashboard-bg-url', theme.dashboard_bg_url ? `url("${absUrl(theme.dashboard_bg_url)}")` : 'none');
  root.style.setProperty('--login-bg-url', theme.login_bg_url ? `url("${absUrl(theme.login_bg_url)}")` : 'none');
}

function ProtectedRoute({ children, user, path }) {
  if (!user) return <Navigate to="/login" replace />;
  if (path && !canAccess(user, path)) return <Navigate to="/dashboard" replace />;
  return children;
}

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [gymSettings, setGymSettings] = useState(null);

  const loadPublicSettings = async () => {
    try {
      const res = await api.get('/settings/public');
      setGymSettings(res.data);
      applyDynamicTheme(res.data.theme);
    } catch {}
  };

  useEffect(() => {
    const token = localStorage.getItem('gympro_token');
    const stored = localStorage.getItem('gympro_user');
    if (token && stored) {
      try {
        setUser(JSON.parse(stored));
        // Refresh user (incl. permissions) from server
        api.get('/auth/me').then((res) => {
          setUser(res.data);
          localStorage.setItem('gympro_user', JSON.stringify(res.data));
        }).catch(() => {});
      } catch (err) {
        console.error('Failed to parse stored user:', err);
        localStorage.removeItem('gympro_token');
        localStorage.removeItem('gympro_user');
      }
    }
    loadPublicSettings();
    setLoading(false);

    // Listen for settings updates
    const handleSettingsUpdate = () => loadPublicSettings();
    window.addEventListener('settings-updated', handleSettingsUpdate);
    return () => window.removeEventListener('settings-updated', handleSettingsUpdate);
  }, []);

  const handleLogin = (userData, token) => {
    localStorage.setItem('gympro_token', token);
    localStorage.setItem('gympro_user', JSON.stringify(userData));
    setUser(userData);
  };

  const handleLogout = async () => {
    try { await api.post('/auth/logout'); } catch {}
    localStorage.removeItem('gympro_token');
    localStorage.removeItem('gympro_user');
    setUser(null);
  };

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-background">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ user, handleLogin, handleLogout }}>
      <BrowserRouter>
        <Toaster position="top-right" richColors />
        <Routes>
          <Route path="/login" element={
            user ? <Navigate to="/dashboard" replace /> : <LoginPage onLogin={handleLogin} gymSettings={gymSettings} />
          } />
          <Route path="/dashboard" element={
            <ProtectedRoute user={user} path="/dashboard">
              <Layout user={user} onLogout={handleLogout} gymSettings={gymSettings}><DashboardPage gymSettings={gymSettings} /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/members" element={
            <ProtectedRoute user={user} path="/members">
              <Layout user={user} onLogout={handleLogout} gymSettings={gymSettings}><MembersPage /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/members/:id" element={
            <ProtectedRoute user={user} path="/members/:id">
              <Layout user={user} onLogout={handleLogout} gymSettings={gymSettings}><MemberDetailPage /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/expenses" element={
            <ProtectedRoute user={user} path="/expenses">
              <Layout user={user} onLogout={handleLogout} gymSettings={gymSettings}><ExpensesPage /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/cash-flow" element={
            <ProtectedRoute user={user} path="/cash-flow">
              <Layout user={user} onLogout={handleLogout} gymSettings={gymSettings}><CashFlowPage /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/staff" element={
            <ProtectedRoute user={user} path="/staff">
              <Layout user={user} onLogout={handleLogout} gymSettings={gymSettings}><StaffPage /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/staff/:id" element={
            <ProtectedRoute user={user} path="/staff/:id">
              <Layout user={user} onLogout={handleLogout} gymSettings={gymSettings}><StaffDetailPage /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/body-progress" element={
            <ProtectedRoute user={user} path="/body-progress">
              <Layout user={user} onLogout={handleLogout} gymSettings={gymSettings}><BodyProgressPage /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/payments" element={
            <ProtectedRoute user={user} path="/payments">
              <Layout user={user} onLogout={handleLogout} gymSettings={gymSettings}><PaymentsPage /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/notifications" element={
            <ProtectedRoute user={user} path="/notifications">
              <Layout user={user} onLogout={handleLogout} gymSettings={gymSettings}><NotificationsPage /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/check-in" element={
            <ProtectedRoute user={user} path="/check-in">
              <Layout user={user} onLogout={handleLogout} gymSettings={gymSettings}><MemberAttendancePage /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/ad-campaigns" element={
            <ProtectedRoute user={user} path="/ad-campaigns">
              <Layout user={user} onLogout={handleLogout} gymSettings={gymSettings}><AdCampaignsPage /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/referrals" element={
            <ProtectedRoute user={user} path="/referrals">
              <Layout user={user} onLogout={handleLogout} gymSettings={gymSettings}><ReferralsPage /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/settings" element={
            <ProtectedRoute user={user} path="/settings">
              <Layout user={user} onLogout={handleLogout} gymSettings={gymSettings}><SettingsPage /></Layout>
            </ProtectedRoute>
          } />
          <Route path="*" element={<Navigate to={user ? "/dashboard" : "/login"} replace />} />
        </Routes>
      </BrowserRouter>
    </AuthContext.Provider>
  );
}

export default App;
