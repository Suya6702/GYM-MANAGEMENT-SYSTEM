import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dumbbell, Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';

export default function LoginPage({ onLogin, gymSettings }) {
  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const navigate = useNavigate();

  const backendUrl = process.env.REACT_APP_BACKEND_URL || '';
  const themeLoginBg = gymSettings?.theme?.login_bg_url;
  const resolvedLoginBg = themeLoginBg && themeLoginBg.startsWith('/') ? `${backendUrl}${themeLoginBg}` : themeLoginBg;
  const overlayOpacity = gymSettings?.theme?.overlay_opacity ?? 0.6;
  const overlayBlur = gymSettings?.theme?.overlay_blur ?? 8;
  const gymName = gymSettings?.gym_name || 'GymPro';
  const logoUrl = gymSettings?.logo_url;
  const resolvedLogo = logoUrl && logoUrl.startsWith('/') ? `${backendUrl}${logoUrl}` : logoUrl;

  const handleSeed = async () => {
    setSeeding(true);
    try {
      const res = await api.post('/seed');
      if (res.data.seeded) {
        toast.success('Demo data created! Login with owner / admin123');
      } else {
        toast.info('Data already exists. Login with owner / admin123');
      }
      setLoginId('owner');
      setPassword('admin123');
    } catch (err) {
      toast.error('Failed to seed data');
    }
    setSeeding(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!loginId || !password) {
      toast.error('Please fill in all fields');
      return;
    }
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { login_id: loginId, password });
      onLogin(res.data.user, res.data.access_token);
      toast.success(`Welcome back, ${res.data.user.full_name}!`);
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Invalid credentials');
    }
    setLoading(false);
  };

  // Choose image: theme-driven custom bg, else default Unsplash
  const leftBgImage = resolvedLoginBg || 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=1200&q=80';

  return (
    <div className="min-h-screen flex" data-testid="login-page">
      {/* Left panel - Image */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden">
        <img
          src={leftBgImage}
          alt="Gym interior"
          className="absolute inset-0 w-full h-full object-cover"
          data-testid="login-bg-image"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-background via-background/80 to-transparent"
          style={{ opacity: overlayOpacity, backdropFilter: `blur(${overlayBlur}px)` }}
        />
        <div className="relative z-10 flex flex-col justify-end p-12">
          {resolvedLogo && <img src={resolvedLogo} alt={gymName} className="w-12 h-12 rounded-sm object-cover mb-4" />}
          <h1 className="font-heading text-5xl font-bold tracking-tight uppercase text-foreground mb-3">
            {gymName}
          </h1>
          <p className="text-lg text-muted-foreground max-w-md">
            Complete gym management platform. Memberships, finances, staff, and progress tracking in one place.
          </p>
        </div>
      </div>

      {/* Right panel - Login form */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-sm space-y-8">
          <div className="lg:hidden flex items-center gap-3 mb-8">
            {resolvedLogo ? (
              <img src={resolvedLogo} alt={gymName} className="w-10 h-10 rounded-sm object-cover" />
            ) : (
              <div className="w-10 h-10 rounded-sm bg-primary flex items-center justify-center">
                <Dumbbell className="w-5 h-5 text-primary-foreground" />
              </div>
            )}
            <span className="font-heading text-2xl font-bold tracking-tight uppercase">{gymName}</span>
          </div>

          <div>
            <h2 className="font-heading text-3xl font-bold tracking-tight uppercase">Sign In</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Enter your credentials to access the dashboard
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="login_id" className="text-xs uppercase tracking-wide text-muted-foreground">Login ID or Email</Label>
              <Input
                id="login_id"
                type="text"
                autoComplete="username"
                value={loginId}
                onChange={(e) => setLoginId(e.target.value)}
                placeholder="owner or owner@gympro.com"
                className="h-11 bg-secondary border-border"
                data-testid="login-id-input"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="text-xs uppercase tracking-wide text-muted-foreground">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="h-11 bg-secondary border-border pr-10"
                  data-testid="login-password-input"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  data-testid="login-show-password-btn"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <Button
              type="submit"
              className="w-full h-11 font-heading font-semibold tracking-wide uppercase shadow-[0_0_15px_rgba(249,115,22,0.25)]"
              disabled={loading}
              data-testid="login-submit-btn"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </Button>
          </form>

          <div className="pt-4 border-t border-border">
            <Button
              variant="outline"
              onClick={handleSeed}
              disabled={seeding}
              className="w-full text-sm"
              data-testid="seed-data-btn"
            >
              {seeding ? 'Creating demo data...' : 'Load Demo Data'}
            </Button>
            <div className="mt-3 text-xs text-muted-foreground text-center space-y-1">
              <p>Demo logins (password: <span className="text-primary font-medium">admin123</span>)</p>
              <p><span className="text-primary font-medium">owner</span> · <span className="text-primary font-medium">manager</span> · <span className="text-primary font-medium">trainer</span> · <span className="text-primary font-medium">frontdesk</span></p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
