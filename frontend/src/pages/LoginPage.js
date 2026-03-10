import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dumbbell, Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';

export default function LoginPage({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const navigate = useNavigate();

  const handleSeed = async () => {
    setSeeding(true);
    try {
      const res = await api.post('/seed');
      if (res.data.seeded) {
        toast.success('Demo data created! Login with owner@gympro.com / admin123');
        setEmail('owner@gympro.com');
        setPassword('admin123');
      } else {
        toast.info('Data already exists. Login with owner@gympro.com / admin123');
        setEmail('owner@gympro.com');
        setPassword('admin123');
      }
    } catch (err) {
      toast.error('Failed to seed data');
    }
    setSeeding(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error('Please fill in all fields');
      return;
    }
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { email, password });
      onLogin(res.data.user, res.data.access_token);
      toast.success(`Welcome back, ${res.data.user.full_name}!`);
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Invalid credentials');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex" data-testid="login-page">
      {/* Left panel - Image */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden">
        <img
          src="https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=1200&q=80"
          alt="Gym interior"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-background via-background/80 to-transparent" />
        <div className="relative z-10 flex flex-col justify-end p-12">
          <h1 className="font-heading text-5xl font-bold tracking-tight uppercase text-foreground mb-3">
            GymPro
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
            <div className="w-10 h-10 rounded-sm bg-primary flex items-center justify-center">
              <Dumbbell className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="font-heading text-2xl font-bold tracking-tight uppercase">GymPro</span>
          </div>

          <div>
            <h2 className="font-heading text-3xl font-bold tracking-tight uppercase">Sign In</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Enter your credentials to access the dashboard
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-xs uppercase tracking-wide text-muted-foreground">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="owner@gympro.com"
                className="h-11 bg-secondary border-border"
                data-testid="login-email-input"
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
            <p className="mt-3 text-xs text-muted-foreground text-center">
              Click above to populate demo data, then login with<br />
              <span className="text-primary font-medium">owner@gympro.com</span> / <span className="text-primary font-medium">admin123</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
