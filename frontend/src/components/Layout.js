import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard, Users, Dumbbell, Receipt, ArrowLeftRight,
  UserCog, Bell, LogOut, Menu, X, ChevronRight, CreditCard,
  Settings, Megaphone, Gift, LogIn
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PATH_PERMISSIONS, ROLE_ROUTES } from '@/App';
import '@/App.css';

const navItems = [
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/members', label: 'Members', icon: Users },
  { path: '/check-in', label: 'Check-In/Out', icon: LogIn },
  { path: '/expenses', label: 'Expenses', icon: Receipt },
  { path: '/cash-flow', label: 'Cash Flow', icon: ArrowLeftRight },
  { path: '/staff', label: 'Staff', icon: UserCog },
  { path: '/body-progress', label: 'Body Progress', icon: Dumbbell },
  { path: '/payments', label: 'Payments', icon: CreditCard },
  { path: '/ad-campaigns', label: 'Ad Campaigns', icon: Megaphone },
  { path: '/referrals', label: 'Referrals', icon: Gift },
  { path: '/notifications', label: 'Notifications', icon: Bell },
  { path: '/settings', label: 'Settings', icon: Settings },
];

export default function Layout({ children, user, onLogout, gymSettings }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await onLogout();
    navigate('/login');
  };

  const roleLabel = {
    owner: 'Owner',
    manager: 'Manager',
    trainer: 'Trainer',
    front_desk: 'Front Desk',
  };

  const allowed = ROLE_ROUTES[user?.role] || [];
  const ownerAll = allowed.includes('*') || user?.role === 'owner';
  const userPerms = user?.permissions || [];
  const filteredNav = navItems.filter(item => {
    if (ownerAll) return true;
    const reqPerm = PATH_PERMISSIONS[item.path];
    // Prefer permissions if user has any; otherwise legacy role allowlist
    if (userPerms.length > 0) return reqPerm ? userPerms.includes(reqPerm) : false;
    return allowed.includes(item.path);
  });

  const gymName = gymSettings?.gym_name || 'GymPro';
  const logoUrl = gymSettings?.logo_url;
  const backendUrl = process.env.REACT_APP_BACKEND_URL || '';
  const resolvedLogo = logoUrl && logoUrl.startsWith('/') ? `${backendUrl}${logoUrl}` : logoUrl;
  const sidebarBg = gymSettings?.theme?.sidebar_color;
  const sidebarText = gymSettings?.theme?.sidebar_text_color;
  const sidebarStyle = sidebarBg ? { backgroundColor: sidebarBg, color: sidebarText || undefined } : undefined;

  return (
    <div className="flex h-screen overflow-hidden bg-background" data-testid="app-layout">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        data-testid="sidebar"
        style={sidebarStyle}
        className={cn(
          "fixed lg:static inset-y-0 left-0 z-50 w-64 flex flex-col border-r border-border bg-card/95 backdrop-blur-xl transition-transform duration-300",
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
        {/* Logo */}
        <div className="flex items-center justify-between h-16 px-6 border-b border-border">
          <Link to="/dashboard" className="flex items-center gap-2.5">
            {resolvedLogo ? (
              <img src={resolvedLogo} alt={gymName} className="w-8 h-8 rounded-sm object-cover" data-testid="sidebar-logo" />
            ) : (
              <div className="w-8 h-8 rounded-sm bg-primary flex items-center justify-center" data-testid="sidebar-logo-fallback">
                <Dumbbell className="w-4.5 h-4.5 text-primary-foreground" />
              </div>
            )}
            <span className="font-heading text-xl font-bold tracking-tight text-foreground uppercase" data-testid="sidebar-gym-name">
              {gymName}
            </span>
          </Link>
          <button
            className="lg:hidden text-muted-foreground hover:text-foreground"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Nav links */}
        <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
          {filteredNav.map((item) => {
            const isActive = location.pathname.startsWith(item.path);
            const Icon = item.icon;
            return (
              <Link
                key={item.path}
                to={item.path}
                data-testid={`nav-${item.path.slice(1)}`}
                onClick={() => setSidebarOpen(false)}
                className={cn(
                  "sidebar-link flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium",
                  isActive
                    ? "active"
                    : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                )}
              >
                <Icon className="w-4.5 h-4.5 shrink-0" />
                <span>{item.label}</span>
                {isActive && <ChevronRight className="w-3.5 h-3.5 ml-auto opacity-60" />}
              </Link>
            );
          })}
        </nav>

        {/* User section */}
        <div className="p-4 border-t border-border">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-full bg-primary/15 flex items-center justify-center text-primary font-heading font-bold text-sm">
              {user?.full_name?.charAt(0) || 'U'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{user?.full_name || 'User'}</p>
              <p className="text-xs text-muted-foreground">{roleLabel[user?.role] || user?.role}</p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleLogout}
            className="w-full justify-start text-muted-foreground hover:text-destructive"
            data-testid="logout-btn"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Sign Out
          </Button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar */}
        <header className="h-16 flex items-center justify-between px-4 lg:px-8 border-b border-border bg-card/50 backdrop-blur-md">
          <button
            className="lg:hidden text-muted-foreground hover:text-foreground"
            onClick={() => setSidebarOpen(true)}
            data-testid="mobile-menu-btn"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="hidden lg:block">
            <h2 className="font-heading text-lg font-semibold tracking-tight uppercase text-muted-foreground">
              {navItems.find(n => location.pathname.startsWith(n.path))?.label || 'GymPro'}
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs px-2.5 py-1 rounded-full bg-primary/10 text-primary font-medium tracking-wide uppercase">
              {roleLabel[user?.role] || 'User'}
            </span>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
