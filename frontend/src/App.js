import React, { useState, useEffect, createContext, useContext } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import '@/App.css';
import api, { isDemoMode } from '@/lib/api';
import { DEMO_USER } from '@/lib/demoApi';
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
    root.style.setProperty('--primary', hexToHSL(theme.primary_color));
    root.style.setProperty('--ring', hexToHSL(theme.primary_color));
    root.style.setProperty('--accent', hexToHSL(theme.primary_color));
    root.style.setProperty('--chart-1', hexToHSL(theme.primary_color));
  }
  if (theme.accent_color) {
    root.style.setProperty('--chart-2', hexToHSL(theme.accent_color));
    root.style.setProperty('--info', hexToHSL(theme.accent_color));
  }
}

function ProtectedRoute({ children, user }) {
  if (!user) return <Navigate to="/login" replace />;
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
      } catch (err) {
        console.error('Failed to parse stored user:', err);
        localStorage.removeItem('gympro_token');
        localStorage.removeItem('gympro_user');
      }
    } else if (isDemoMode) {
      localStorage.setItem('gympro_token', 'demo-token');
      localStorage.setItem('gympro_user', JSON.stringify(DEMO_USER));
      setUser(DEMO_USER);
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

  const handleLogout = () => {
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
            user ? <Navigate to="/dashboard" replace /> : <LoginPage onLogin={handleLogin} />
          } />
          <Route path="/dashboard" element={
            <ProtectedRoute user={user}>
              <Layout user={user} onLogout={handleLogout} gymSettings={gymSettings}><DashboardPage gymSettings={gymSettings} /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/members" element={
            <ProtectedRoute user={user}>
              <Layout user={user} onLogout={handleLogout} gymSettings={gymSettings}><MembersPage /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/members/:id" element={
            <ProtectedRoute user={user}>
              <Layout user={user} onLogout={handleLogout} gymSettings={gymSettings}><MemberDetailPage /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/expenses" element={
            <ProtectedRoute user={user}>
              <Layout user={user} onLogout={handleLogout} gymSettings={gymSettings}><ExpensesPage /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/cash-flow" element={
            <ProtectedRoute user={user}>
              <Layout user={user} onLogout={handleLogout} gymSettings={gymSettings}><CashFlowPage /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/staff" element={
            <ProtectedRoute user={user}>
              <Layout user={user} onLogout={handleLogout} gymSettings={gymSettings}><StaffPage /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/staff/:id" element={
            <ProtectedRoute user={user}>
              <Layout user={user} onLogout={handleLogout} gymSettings={gymSettings}><StaffDetailPage /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/body-progress" element={
            <ProtectedRoute user={user}>
              <Layout user={user} onLogout={handleLogout} gymSettings={gymSettings}><BodyProgressPage /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/payments" element={
            <ProtectedRoute user={user}>
              <Layout user={user} onLogout={handleLogout} gymSettings={gymSettings}><PaymentsPage /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/notifications" element={
            <ProtectedRoute user={user}>
              <Layout user={user} onLogout={handleLogout} gymSettings={gymSettings}><NotificationsPage /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/check-in" element={
            <ProtectedRoute user={user}>
              <Layout user={user} onLogout={handleLogout} gymSettings={gymSettings}><MemberAttendancePage /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/ad-campaigns" element={
            <ProtectedRoute user={user}>
              <Layout user={user} onLogout={handleLogout} gymSettings={gymSettings}><AdCampaignsPage /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/referrals" element={
            <ProtectedRoute user={user}>
              <Layout user={user} onLogout={handleLogout} gymSettings={gymSettings}><ReferralsPage /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/settings" element={
            <ProtectedRoute user={user}>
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
