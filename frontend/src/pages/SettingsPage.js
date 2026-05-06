import React, { useState, useEffect } from 'react';
import api from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Building2, Palette, MessageSquare, CreditCard, Save, Check, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';

export default function SettingsPage() {
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Form states
  const [profile, setProfile] = useState({ gym_name: '', logo_url: '', banner_image_url: '', address: '', phone: '', email: '', currency: 'INR' });
  const [theme, setTheme] = useState({ primary_color: '#F97316', accent_color: '#3B82F6', sidebar_color: '#18181B' });
  const [whatsapp, setWhatsapp] = useState({ phone_number_id: '', access_token: '', business_account_id: '' });
  const [razorpay, setRazorpay] = useState({ key_id: '', key_secret: '' });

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
      setTheme(res.data.theme || { primary_color: '#F97316', accent_color: '#3B82F6', sidebar_color: '#18181B' });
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

  useEffect(() => { fetchSettings(); }, []);

  const saveProfile = async () => {
    setSaving(true);
    try {
      await api.put('/settings/profile', profile);
      toast.success('Profile updated');
      // Trigger theme refresh
      window.dispatchEvent(new Event('settings-updated'));
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to save');
    }
    setSaving(false);
  };

  const saveTheme = async () => {
    setSaving(true);
    try {
      await api.put('/settings/theme', theme);
      toast.success('Theme updated — refresh to see changes');
      window.dispatchEvent(new Event('settings-updated'));
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to save');
    }
    setSaving(false);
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

  return (
    <div className="space-y-6 animate-fade-in" data-testid="settings-page">
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight uppercase">Settings</h1>
        <p className="text-sm text-muted-foreground mt-1">Configure your gym — all settings are plug & play</p>
      </div>

      <Tabs defaultValue="profile" className="space-y-4">
        <TabsList className="bg-secondary">
          <TabsTrigger value="profile" data-testid="tab-profile"><Building2 className="w-3.5 h-3.5 mr-1.5" />Profile</TabsTrigger>
          <TabsTrigger value="theme" data-testid="tab-theme"><Palette className="w-3.5 h-3.5 mr-1.5" />Theme</TabsTrigger>
          <TabsTrigger value="whatsapp" data-testid="tab-whatsapp"><MessageSquare className="w-3.5 h-3.5 mr-1.5" />WhatsApp</TabsTrigger>
          <TabsTrigger value="razorpay" data-testid="tab-razorpay"><CreditCard className="w-3.5 h-3.5 mr-1.5" />Razorpay</TabsTrigger>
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
              <div className="space-y-2">
                <Label className="text-xs uppercase tracking-wide text-muted-foreground">Logo URL</Label>
                <Input value={profile.logo_url} onChange={(e) => setProfile({...profile, logo_url: e.target.value})} placeholder="https://your-logo.com/logo.png" className="bg-secondary" data-testid="setting-logo-url" />
                {profile.logo_url && <img src={profile.logo_url} alt="Logo" className="h-12 mt-2 rounded" />}
              </div>
              <div className="space-y-2">
                <Label className="text-xs uppercase tracking-wide text-muted-foreground">Banner Image URL (Dashboard)</Label>
                <Input value={profile.banner_image_url} onChange={(e) => setProfile({...profile, banner_image_url: e.target.value})} placeholder="https://your-gym.com/banner.jpg" className="bg-secondary" data-testid="setting-banner-url" />
                {profile.banner_image_url && <img src={profile.banner_image_url} alt="Banner" className="h-24 mt-2 rounded-lg object-cover w-full max-w-md" />}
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

        {/* Theme Tab */}
        <TabsContent value="theme">
          <Card className="border-border">
            <CardHeader><CardTitle className="font-heading text-base font-semibold tracking-wide uppercase">Color Theme</CardTitle></CardHeader>
            <CardContent className="space-y-6">
              <p className="text-sm text-muted-foreground">Customize the look and feel of your GymPro dashboard</p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-3">
                  <Label className="text-xs uppercase tracking-wide text-muted-foreground">Primary Color</Label>
                  <div className="flex items-center gap-3">
                    <input type="color" value={theme.primary_color} onChange={(e) => setTheme({...theme, primary_color: e.target.value})} className="w-12 h-10 rounded cursor-pointer border border-border bg-transparent" data-testid="color-primary" />
                    <Input value={theme.primary_color} onChange={(e) => setTheme({...theme, primary_color: e.target.value})} className="bg-secondary flex-1" />
                  </div>
                  <div className="h-8 rounded-md" style={{backgroundColor: theme.primary_color}} />
                </div>
                <div className="space-y-3">
                  <Label className="text-xs uppercase tracking-wide text-muted-foreground">Accent Color</Label>
                  <div className="flex items-center gap-3">
                    <input type="color" value={theme.accent_color} onChange={(e) => setTheme({...theme, accent_color: e.target.value})} className="w-12 h-10 rounded cursor-pointer border border-border bg-transparent" data-testid="color-accent" />
                    <Input value={theme.accent_color} onChange={(e) => setTheme({...theme, accent_color: e.target.value})} className="bg-secondary flex-1" />
                  </div>
                  <div className="h-8 rounded-md" style={{backgroundColor: theme.accent_color}} />
                </div>
                <div className="space-y-3">
                  <Label className="text-xs uppercase tracking-wide text-muted-foreground">Sidebar Color</Label>
                  <div className="flex items-center gap-3">
                    <input type="color" value={theme.sidebar_color} onChange={(e) => setTheme({...theme, sidebar_color: e.target.value})} className="w-12 h-10 rounded cursor-pointer border border-border bg-transparent" />
                    <Input value={theme.sidebar_color} onChange={(e) => setTheme({...theme, sidebar_color: e.target.value})} className="bg-secondary flex-1" />
                  </div>
                  <div className="h-8 rounded-md" style={{backgroundColor: theme.sidebar_color}} />
                </div>
              </div>
              <Button onClick={saveTheme} disabled={saving} data-testid="save-theme-btn"><Palette className="w-4 h-4 mr-2" />{saving ? 'Saving...' : 'Save Theme'}</Button>
            </CardContent>
          </Card>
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
      </Tabs>
    </div>
  );
}
