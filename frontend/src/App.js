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
import { Toaster } from '@/components/ui/sonner';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

function ProtectedRoute({ children, user }) {
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('gympro_token');
    const stored = localStorage.getItem('gympro_user');
    if (token && stored) {
      try {
        setUser(JSON.parse(stored));
      } catch {
        localStorage.clear();
      }
    }
    setLoading(false);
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
              <Layout user={user} onLogout={handleLogout}><DashboardPage /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/members" element={
            <ProtectedRoute user={user}>
              <Layout user={user} onLogout={handleLogout}><MembersPage /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/members/:id" element={
            <ProtectedRoute user={user}>
              <Layout user={user} onLogout={handleLogout}><MemberDetailPage /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/expenses" element={
            <ProtectedRoute user={user}>
              <Layout user={user} onLogout={handleLogout}><ExpensesPage /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/cash-flow" element={
            <ProtectedRoute user={user}>
              <Layout user={user} onLogout={handleLogout}><CashFlowPage /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/staff" element={
            <ProtectedRoute user={user}>
              <Layout user={user} onLogout={handleLogout}><StaffPage /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/staff/:id" element={
            <ProtectedRoute user={user}>
              <Layout user={user} onLogout={handleLogout}><StaffDetailPage /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/body-progress" element={
            <ProtectedRoute user={user}>
              <Layout user={user} onLogout={handleLogout}><BodyProgressPage /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/payments" element={
            <ProtectedRoute user={user}>
              <Layout user={user} onLogout={handleLogout}><PaymentsPage /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/notifications" element={
            <ProtectedRoute user={user}>
              <Layout user={user} onLogout={handleLogout}><NotificationsPage /></Layout>
            </ProtectedRoute>
          } />
          <Route path="*" element={<Navigate to={user ? "/dashboard" : "/login"} replace />} />
        </Routes>
      </BrowserRouter>
    </AuthContext.Provider>
  );
}

export default App;
