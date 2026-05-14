import React, { useState, useEffect, useRef } from 'react';
import api from '@/lib/api';
import { useAuth } from '@/App';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import {
  Building2, Palette, MessageSquare, CreditCard, Save, AlertTriangle,
  Image as ImageIcon, Upload, Sparkles, RotateCcw, Eye, Users,
} from 'lucide-react';
import { toast } from 'sonner';
import UserManagementPanel from '@/pages/UserManagementPanel';

const DEFAULT_THEME = {
  primary_color: '#F97316',
  accent_color: '#3B82F6',
  sidebar_color: '#18181B',
  sidebar_text_color: '#FAFAFA',
  background_color: '#09090B',
  text_color: '#FAFAFA',
  font_family: 'Inter',
  dashboard_bg_url: '',
  login_bg_url: '',
  overlay_opacity: 0.6,
  overlay_blur: 8,
  preset: 'electric-orange',
};

const FONTS = ['Inter', 'Roboto', 'Poppins', 'Barlow', 'Barlow Condensed', 'Montserrat', 'Open Sans', 'Lato', 'Oswald'];

export default function SettingsPage() {
  const { user } = useAuth() || {};
  const isOwner = user?.role === 'owner';
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [presets, setPresets] = useState([]);

  // Form states
  const [profile, setProfile] = useState({ gym_name: '', logo_url: '', banner_image_url: '', address: '', phone: '', email: '', currency: 'INR' });
  const [theme, setTheme] = useState(DEFAULT_THEME);
  const [whatsapp, setWhatsapp] = useState({ phone_number_id: '', access_token: '', business_account_id: '' });
  const [razorpay, setRazorpay] = useState({ key_id: '', key_secret: '' });

  const logoRef = useRef(null);
  const dashboardBgRef = useRef(null);
  const loginBgRef = useRef(null);

  const backendUrl = process.env.REACT_APP_BACKEND_URL || '';
  const resolveUrl = (u) => (u && u.startsWith('/') ? `${backendUrl}${u}` : u);

  const fetchSettings = async () => {
    try {
      const res = await api.get('/settings');
      setSettings(res.data);
      setProfile({
        gym_name: res.data.gym_name || '',
        logo_url: res.data.logo_url || '',
        banner_image_url: res.data.banner_image_url || '',
        address: res.data.address || '',
        phone: res.data.phone || '',
        email: res.data.email || '',
        currency: res.data.currency || 'INR'
      });
      setTheme({ ...DEFAULT_THEME, ...(res.data.theme || {}) });
      setWhatsapp({
        phone_number_id: res.data.whatsapp?.phone_number_id || '',
        access_token: res.data.whatsapp?.access_token === '***hidden***' ? '' : (res.data.whatsapp?.access_token || ''),
        business_account_id: res.data.whatsapp?.business_account_id || ''
      });
      setRazorpay({
        key_id: res.data.razorpay?.key_id || '',
        key_secret: res.data.razorpay?.key_secret === '***hidden***' ? '' : (res.data.razorpay?.key_secret || '')
      });
    } catch (err) {
      toast.error('Failed to load settings');
    }
    setLoading(false);
  };

  const fetchPresets = async () => {
    try {
      const res = await api.get('/theme/presets');
      setPresets(res.data);
    } catch {}
  };

  useEffect(() => { fetchSettings(); fetchPresets(); }, []);

  const broadcastSettingsUpdated = () => window.dispatchEvent(new Event('settings-updated'));

  const saveProfile = async () => {
    setSaving(true);
    try {
      await api.put('/settings/profile', profile);
      toast.success('Profile updated');
      broadcastSettingsUpdated();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to save');
    }
    setSaving(false);
  };

  const saveTheme = async () => {
    setSaving(true);
    try {
      const { preset, ...rest } = theme;
      await api.put('/theme/update', rest);
      toast.success('Theme updated');
      broadcastSettingsUpdated();
      await fetchSettings();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to save');
    }
    setSaving(false);
  };

  const applyPreset = async (key) => {
    setSaving(true);
    try {
      const res = await api.post(`/theme/apply-preset?preset=${encodeURIComponent(key)}`);
      setTheme({ ...DEFAULT_THEME, ...(res.data.theme || {}) });
      toast.success(`Preset applied: ${key}`);
      broadcastSettingsUpdated();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to apply preset');
    }
    setSaving(false);
  };

  const resetTheme = async () => {
    if (!window.confirm('Reset theme to default? This cannot be undone.')) return;
    setSaving(true);
    try {
      const res = await api.delete('/theme/reset');
      setTheme({ ...DEFAULT_THEME, ...(res.data.theme || {}) });
      toast.success('Theme reset to default');
      broadcastSettingsUpdated();
    } catch (err) {
      toast.error('Failed to reset theme');
    }
    setSaving(false);
  };

  const uploadImage = async (endpoint, file, label) => {
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    try {
      const res = await api.post(endpoint, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success(`${label} uploaded`);
      broadcastSettingsUpdated();
      await fetchSettings();
      return res.data.url;
    } catch (err) {
      toast.error(err.response?.data?.detail || `Failed to upload ${label}`);
    }
  };

  const saveWhatsApp = async () => {
    setSaving(true);
    try {
      const data = {};
      if (whatsapp.phone_number_id) data.phone_number_id = whatsapp.phone_number_id;
      if (whatsapp.access_token) data.access_token = whatsapp.access_token;
      if (whatsapp.business_account_id) data.business_account_id = whatsapp.business_account_id;
      await api.put('/settings/whatsapp', data);
      toast.success('WhatsApp configuration saved');
      fetchSettings();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to save');
    }
    setSaving(false);
  };

  const saveRazorpay = async () => {
    setSaving(true);
    try {
      const data = {};
      if (razorpay.key_id) data.key_id = razorpay.key_id;
      if (razorpay.key_secret) data.key_secret = razorpay.key_secret;
      await api.put('/settings/razorpay', data);
      toast.success('Razorpay configuration saved');
      fetchSettings();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to save');
    }
    setSaving(false);
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>;

  const ColorField = ({ label, value, onChange, testId }) => (
    <div className="space-y-2">
      <Label className="text-xs uppercase tracking-wide text-muted-foreground">{label}</Label>
      <div className="flex items-center gap-3">
        <input type="color" value={value || '#000000'} onChange={(e) => onChange(e.target.value)} className="w-12 h-10 rounded cursor-pointer border border-border bg-transparent" data-testid={testId} />
        <Input value={value || ''} onChange={(e) => onChange(e.target.value)} className="bg-secondary flex-1 font-mono text-xs" />
      </div>
      <div className="h-6 rounded-md border border-border" style={{ backgroundColor: value }} />
    </div>
  );

  return (
    <div className="space-y-6 animate-fade-in" data-testid="settings-page">
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight uppercase">Settings</h1>
        <p className="text-sm text-muted-foreground mt-1">Configure your gym — all settings are plug & play</p>
      </div>

      <Tabs defaultValue="profile" className="space-y-4">
        <TabsList className="bg-secondary flex-wrap h-auto">
          <TabsTrigger value="profile" data-testid="tab-profile"><Building2 className="w-3.5 h-3.5 mr-1.5" />Profile</TabsTrigger>
          <TabsTrigger value="appearance" data-testid="tab-appearance"><Palette className="w-3.5 h-3.5 mr-1.5" />Appearance</TabsTrigger>
          <TabsTrigger value="whatsapp" data-testid="tab-whatsapp"><MessageSquare className="w-3.5 h-3.5 mr-1.5" />WhatsApp</TabsTrigger>
          <TabsTrigger value="razorpay" data-testid="tab-razorpay"><CreditCard className="w-3.5 h-3.5 mr-1.5" />Razorpay</TabsTrigger>
          {isOwner && <TabsTrigger value="users" data-testid="tab-users"><Users className="w-3.5 h-3.5 mr-1.5" />User Management</TabsTrigger>}
        </TabsList>

        {/* Profile Tab */}
        <TabsContent value="profile">
          <Card className="border-border">
            <CardHeader><CardTitle className="font-heading text-base font-semibold tracking-wide uppercase">Gym Profile</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-xs uppercase tracking-wide text-muted-foreground">Gym Name</Label>
                  <Input value={profile.gym_name} onChange={(e) => setProfile({...profile, gym_name: e.target.value})} className="bg-secondary" data-testid="setting-gym-name" />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs uppercase tracking-wide text-muted-foreground">Currency</Label>
                  <Input value={profile.currency} onChange={(e) => setProfile({...profile, currency: e.target.value})} className="bg-secondary" />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-xs uppercase tracking-wide text-muted-foreground">Address</Label>
                  <Input value={profile.address} onChange={(e) => setProfile({...profile, address: e.target.value})} className="bg-secondary" />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs uppercase tracking-wide text-muted-foreground">Phone</Label>
                  <Input value={profile.phone} onChange={(e) => setProfile({...profile, phone: e.target.value})} className="bg-secondary" />
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-xs uppercase tracking-wide text-muted-foreground">Email</Label>
                <Input value={profile.email} onChange={(e) => setProfile({...profile, email: e.target.value})} className="bg-secondary" />
              </div>
              <Button onClick={saveProfile} disabled={saving} data-testid="save-profile-btn"><Save className="w-4 h-4 mr-2" />{saving ? 'Saving...' : 'Save Profile'}</Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Appearance Tab (Phase 3) */}
        <TabsContent value="appearance">
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <div className="xl:col-span-2 space-y-6">
              {/* Presets */}
              <Card className="border-border" data-testid="theme-presets-card">
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="font-heading text-base font-semibold tracking-wide uppercase flex items-center gap-2">
                    <Sparkles className="w-4 h-4" /> Theme Presets
                  </CardTitle>
                  <Button variant="ghost" size="sm" onClick={resetTheme} data-testid="reset-theme-btn"><RotateCcw className="w-3.5 h-3.5 mr-1.5" />Reset</Button>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {presets.map((p) => (
                      <button
                        key={p.key}
                        type="button"
                        onClick={() => applyPreset(p.key)}
                        data-testid={`preset-${p.key}`}
                        className={`group text-left p-3 rounded-md border transition-all ${theme.preset === p.key ? 'border-primary ring-2 ring-primary/30' : 'border-border hover:border-primary/50'}`}
                      >
                        <div className="flex gap-1.5 mb-2">
                          <span className="w-6 h-6 rounded" style={{ backgroundColor: p.primary_color }} />
                          <span className="w-6 h-6 rounded" style={{ backgroundColor: p.accent_color }} />
                          <span className="w-6 h-6 rounded border border-border" style={{ backgroundColor: p.sidebar_color }} />
                        </div>
                        <p className="text-xs font-medium capitalize">{p.key.replace(/-/g, ' ')}</p>
                      </button>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Colors */}
              <Card className="border-border" data-testid="theme-colors-card">
                <CardHeader><CardTitle className="font-heading text-base font-semibold tracking-wide uppercase">Colors</CardTitle></CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <ColorField label="Primary" value={theme.primary_color} onChange={(v) => setTheme({...theme, primary_color: v})} testId="color-primary" />
                    <ColorField label="Accent" value={theme.accent_color} onChange={(v) => setTheme({...theme, accent_color: v})} testId="color-accent" />
                    <ColorField label="Sidebar BG" value={theme.sidebar_color} onChange={(v) => setTheme({...theme, sidebar_color: v})} testId="color-sidebar" />
                    <ColorField label="Sidebar Text" value={theme.sidebar_text_color} onChange={(v) => setTheme({...theme, sidebar_text_color: v})} testId="color-sidebar-text" />
                    <ColorField label="App BG" value={theme.background_color} onChange={(v) => setTheme({...theme, background_color: v})} testId="color-app-bg" />
                    <ColorField label="Text" value={theme.text_color} onChange={(v) => setTheme({...theme, text_color: v})} testId="color-text" />
                  </div>
                  <div className="mt-6 space-y-2">
                    <Label className="text-xs uppercase tracking-wide text-muted-foreground">Font Family</Label>
                    <select
                      value={theme.font_family || 'Inter'}
                      onChange={(e) => setTheme({...theme, font_family: e.target.value})}
                      className="w-full h-10 rounded-md border border-border bg-secondary px-3 text-sm"
                      data-testid="font-family-select"
                    >
                      {FONTS.map((f) => <option key={f} value={f}>{f}</option>)}
                    </select>
                  </div>
                </CardContent>
              </Card>

              {/* Backgrounds */}
              <Card className="border-border" data-testid="theme-backgrounds-card">
                <CardHeader><CardTitle className="font-heading text-base font-semibold tracking-wide uppercase">Backgrounds & Overlay</CardTitle></CardHeader>
                <CardContent className="space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="text-xs uppercase tracking-wide text-muted-foreground">Login Page Background</Label>
                      {theme.login_bg_url && (
                        <img src={resolveUrl(theme.login_bg_url)} alt="login-bg" className="w-full h-32 object-cover rounded-md border border-border" />
                      )}
                      <input ref={loginBgRef} type="file" accept="image/*" className="hidden" onChange={(e) => uploadImage('/theme/upload-login-bg', e.target.files?.[0], 'Login background')} data-testid="upload-login-bg-input" />
                      <Button variant="outline" size="sm" onClick={() => loginBgRef.current?.click()} data-testid="upload-login-bg-btn"><Upload className="w-3.5 h-3.5 mr-1.5" />Upload Image</Button>
                      {theme.login_bg_url && (
                        <Button variant="ghost" size="sm" onClick={() => setTheme({...theme, login_bg_url: ''})} className="ml-2">Remove</Button>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs uppercase tracking-wide text-muted-foreground">Dashboard Background</Label>
                      {theme.dashboard_bg_url && (
                        <img src={resolveUrl(theme.dashboard_bg_url)} alt="dashboard-bg" className="w-full h-32 object-cover rounded-md border border-border" />
                      )}
                      <input ref={dashboardBgRef} type="file" accept="image/*" className="hidden" onChange={(e) => uploadImage('/theme/upload-dashboard-bg', e.target.files?.[0], 'Dashboard background')} data-testid="upload-dashboard-bg-input" />
                      <Button variant="outline" size="sm" onClick={() => dashboardBgRef.current?.click()} data-testid="upload-dashboard-bg-btn"><Upload className="w-3.5 h-3.5 mr-1.5" />Upload Image</Button>
                      {theme.dashboard_bg_url && (
                        <Button variant="ghost" size="sm" onClick={() => setTheme({...theme, dashboard_bg_url: ''})} className="ml-2">Remove</Button>
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                    <div className="space-y-2">
                      <Label className="text-xs uppercase tracking-wide text-muted-foreground">Overlay Opacity ({(theme.overlay_opacity ?? 0.6).toFixed(2)})</Label>
                      <input type="range" min="0" max="1" step="0.05" value={theme.overlay_opacity ?? 0.6} onChange={(e) => setTheme({...theme, overlay_opacity: parseFloat(e.target.value)})} className="w-full" data-testid="overlay-opacity-slider" />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs uppercase tracking-wide text-muted-foreground">Overlay Blur ({theme.overlay_blur ?? 8}px)</Label>
                      <input type="range" min="0" max="30" step="1" value={theme.overlay_blur ?? 8} onChange={(e) => setTheme({...theme, overlay_blur: parseInt(e.target.value, 10)})} className="w-full" data-testid="overlay-blur-slider" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Branding */}
              <Card className="border-border" data-testid="theme-branding-card">
                <CardHeader><CardTitle className="font-heading text-base font-semibold tracking-wide uppercase">Branding (Logo)</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center gap-4">
                    <div className="w-20 h-20 rounded-md border border-border bg-secondary flex items-center justify-center overflow-hidden">
                      {profile.logo_url ? (
                        <img src={resolveUrl(profile.logo_url)} alt="logo" className="w-full h-full object-cover" />
                      ) : (
                        <ImageIcon className="w-8 h-8 text-muted-foreground" />
                      )}
                    </div>
                    <div className="flex-1 space-y-2">
                      <Input value={profile.logo_url} onChange={(e) => setProfile({...profile, logo_url: e.target.value})} placeholder="https://... or upload below" className="bg-secondary" data-testid="setting-logo-url" />
                      <input ref={logoRef} type="file" accept="image/*" className="hidden" onChange={async (e) => {
                        const url = await uploadImage('/theme/upload-logo', e.target.files?.[0], 'Logo');
                        if (url) setProfile((p) => ({ ...p, logo_url: url }));
                      }} data-testid="upload-logo-input" />
                      <Button variant="outline" size="sm" onClick={() => logoRef.current?.click()} data-testid="upload-logo-btn"><Upload className="w-3.5 h-3.5 mr-1.5" />Upload Logo</Button>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <div className="flex gap-3">
                <Button onClick={saveTheme} disabled={saving} data-testid="save-theme-btn">
                  <Palette className="w-4 h-4 mr-2" />{saving ? 'Saving...' : 'Save Theme'}
                </Button>
                <Button variant="outline" onClick={saveProfile} disabled={saving} data-testid="save-branding-btn">
                  <Save className="w-4 h-4 mr-2" />Save Branding
                </Button>
              </div>
            </div>

            {/* Live Preview */}
            <Card className="border-border h-fit sticky top-4" data-testid="theme-preview-card">
              <CardHeader>
                <CardTitle className="font-heading text-base font-semibold tracking-wide uppercase flex items-center gap-2">
                  <Eye className="w-4 h-4" /> Live Preview
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="rounded-lg overflow-hidden border border-border" style={{ backgroundColor: theme.background_color, color: theme.text_color, fontFamily: theme.font_family }}>
                  <div className="flex">
                    <div className="w-16 p-2 space-y-2" style={{ backgroundColor: theme.sidebar_color, color: theme.sidebar_text_color }}>
                      <div className="w-8 h-8 rounded-sm" style={{ backgroundColor: theme.primary_color }} />
                      <div className="h-2 rounded bg-white/20" />
                      <div className="h-2 rounded bg-white/10" />
                      <div className="h-2 rounded bg-white/10" />
                    </div>
                    <div className="flex-1 p-4 space-y-3 relative min-h-[160px]" style={{
                      backgroundImage: theme.dashboard_bg_url ? `url("${resolveUrl(theme.dashboard_bg_url)}")` : 'none',
                      backgroundSize: 'cover',
                      backgroundPosition: 'center',
                    }}>
                      {theme.dashboard_bg_url && <div className="absolute inset-0" style={{ backgroundColor: theme.background_color, opacity: theme.overlay_opacity, backdropFilter: `blur(${theme.overlay_blur}px)` }} />}
                      <div className="relative z-10 space-y-2">
                        <div className="text-xs uppercase tracking-wider opacity-70">Dashboard</div>
                        <div className="text-lg font-bold" style={{ color: theme.primary_color }}>{profile.gym_name || 'GymPro'}</div>
                        <div className="flex gap-2">
                          <div className="h-8 px-3 rounded text-xs flex items-center font-semibold" style={{ backgroundColor: theme.primary_color, color: '#fff' }}>Primary</div>
                          <div className="h-8 px-3 rounded text-xs flex items-center font-semibold" style={{ backgroundColor: theme.accent_color, color: '#fff' }}>Accent</div>
                        </div>
                        <div className="h-2 rounded w-3/4" style={{ backgroundColor: theme.text_color, opacity: 0.2 }} />
                        <div className="h-2 rounded w-1/2" style={{ backgroundColor: theme.text_color, opacity: 0.2 }} />
                      </div>
                    </div>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground mt-3">This preview reflects unsaved changes. Click <strong>Save Theme</strong> to apply globally.</p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* WhatsApp Tab */}
        <TabsContent value="whatsapp">
          <Card className="border-border">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="font-heading text-base font-semibold tracking-wide uppercase">WhatsApp Business API</CardTitle>
              <Badge variant="outline" className={`text-xs ${settings?.whatsapp?.configured ? 'bg-green-500/10 text-green-400 border-green-500/20' : 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20'}`}>
                {settings?.whatsapp?.configured ? 'Connected' : 'Not Configured'}
              </Badge>
            </CardHeader>
            <CardContent className="space-y-4">
              <Card className="border-border border-blue-500/20 bg-blue-500/5">
                <CardContent className="p-4 text-sm text-blue-300">
                  <p className="font-medium mb-1">Setup Instructions:</p>
                  <ol className="list-decimal list-inside space-y-1 text-xs text-muted-foreground">
                    <li>Go to <a href="https://developers.facebook.com" target="_blank" rel="noreferrer" className="text-blue-400 underline">Meta Developer Portal</a></li>
                    <li>Create a WhatsApp Business app</li>
                    <li>Get your Phone Number ID from WhatsApp &gt; API Setup</li>
                    <li>Generate a permanent Access Token</li>
                    <li>Enter credentials below and save</li>
                  </ol>
                </CardContent>
              </Card>
              <div className="space-y-2">
                <Label className="text-xs uppercase tracking-wide text-muted-foreground">Phone Number ID</Label>
                <Input value={whatsapp.phone_number_id} onChange={(e) => setWhatsapp({...whatsapp, phone_number_id: e.target.value})} placeholder="e.g., 102030405060708" className="bg-secondary" data-testid="wa-phone-id" />
              </div>
              <div className="space-y-2">
                <Label className="text-xs uppercase tracking-wide text-muted-foreground">Access Token</Label>
                <Input type="password" value={whatsapp.access_token} onChange={(e) => setWhatsapp({...whatsapp, access_token: e.target.value})} placeholder="EAAx..." className="bg-secondary" data-testid="wa-access-token" />
              </div>
              <div className="space-y-2">
                <Label className="text-xs uppercase tracking-wide text-muted-foreground">Business Account ID</Label>
                <Input value={whatsapp.business_account_id} onChange={(e) => setWhatsapp({...whatsapp, business_account_id: e.target.value})} placeholder="e.g., 147258369" className="bg-secondary" />
              </div>
              <Button onClick={saveWhatsApp} disabled={saving} data-testid="save-whatsapp-btn"><Save className="w-4 h-4 mr-2" />{saving ? 'Saving...' : 'Save WhatsApp Config'}</Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Razorpay Tab */}
        <TabsContent value="razorpay">
          <Card className="border-border">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="font-heading text-base font-semibold tracking-wide uppercase">Razorpay Payment Gateway</CardTitle>
              <Badge variant="outline" className={`text-xs ${settings?.razorpay?.configured ? 'bg-green-500/10 text-green-400 border-green-500/20' : 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20'}`}>
                {settings?.razorpay?.configured ? 'Connected' : 'Not Configured'}
              </Badge>
            </CardHeader>
            <CardContent className="space-y-4">
              <Card className="border-border border-blue-500/20 bg-blue-500/5">
                <CardContent className="p-4 text-sm text-blue-300">
                  <p className="font-medium mb-1">Setup Instructions:</p>
                  <ol className="list-decimal list-inside space-y-1 text-xs text-muted-foreground">
                    <li>Go to <a href="https://dashboard.razorpay.com" target="_blank" rel="noreferrer" className="text-blue-400 underline">Razorpay Dashboard</a></li>
                    <li>Navigate to Settings &gt; API Keys</li>
                    <li>Generate a Key ID and Key Secret</li>
                    <li>For testing, use Test mode keys (rzp_test_...)</li>
                    <li>Enter credentials below and save</li>
                  </ol>
                  <p className="mt-2 text-xs text-yellow-400 flex items-center gap-1"><AlertTriangle className="w-3 h-3" /> When a member pays via Razorpay link, their membership auto-renews!</p>
                </CardContent>
              </Card>
              <div className="space-y-2">
                <Label className="text-xs uppercase tracking-wide text-muted-foreground">Key ID</Label>
                <Input value={razorpay.key_id} onChange={(e) => setRazorpay({...razorpay, key_id: e.target.value})} placeholder="rzp_test_..." className="bg-secondary" data-testid="rz-key-id" />
              </div>
              <div className="space-y-2">
                <Label className="text-xs uppercase tracking-wide text-muted-foreground">Key Secret</Label>
                <Input type="password" value={razorpay.key_secret} onChange={(e) => setRazorpay({...razorpay, key_secret: e.target.value})} placeholder="Enter key secret" className="bg-secondary" data-testid="rz-key-secret" />
              </div>
              <Button onClick={saveRazorpay} disabled={saving} data-testid="save-razorpay-btn"><Save className="w-4 h-4 mr-2" />{saving ? 'Saving...' : 'Save Razorpay Config'}</Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Users Tab — Owner only */}
        {isOwner && (
          <TabsContent value="users">
            <UserManagementPanel />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
