import React, { useState, useEffect } from 'react';
import api from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Megaphone, TrendingUp, Target, DollarSign, Trash2, Edit } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { toast } from 'sonner';

const PLATFORMS = ['Google Ads', 'Facebook/Meta', 'Instagram', 'YouTube', 'Local Newspaper', 'Pamphlets/Flyers', 'WhatsApp Marketing', 'Referral Program', 'Other'];

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-zinc-900/95 border border-zinc-800 rounded-md px-3 py-2 text-xs shadow-xl">
      <p className="text-muted-foreground mb-1">{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.fill || p.color }} className="font-medium">{p.name}: {p.value}</p>
      ))}
    </div>
  );
};

export default function AdCampaignsPage() {
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState({ name: '', platform: '', start_date: new Date().toISOString().split('T')[0], end_date: '', budget: '', spend: '0', leads_generated: '0', conversions: '0', notes: '' });

  const fetchCampaigns = async () => {
    try {
      const res = await api.get('/ad-campaigns');
      setCampaigns(res.data);
    } catch (err) {
      toast.error('Failed to load campaigns');
    }
    setLoading(false);
  };

  useEffect(() => { fetchCampaigns(); }, []);

  const handleSave = async () => {
    if (!form.name || !form.platform || !form.budget) {
      toast.error('Name, platform, and budget are required');
      return;
    }
    const data = { ...form, budget: parseFloat(form.budget), spend: parseFloat(form.spend || 0), leads_generated: parseInt(form.leads_generated || 0), conversions: parseInt(form.conversions || 0) };
    try {
      if (editId) {
        await api.put(`/ad-campaigns/${editId}`, data);
        toast.success('Campaign updated');
      } else {
        await api.post('/ad-campaigns', data);
        toast.success('Campaign created');
      }
      setShowAdd(false);
      setEditId(null);
      setForm({ name: '', platform: '', start_date: new Date().toISOString().split('T')[0], end_date: '', budget: '', spend: '0', leads_generated: '0', conversions: '0', notes: '' });
      fetchCampaigns();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to save');
    }
  };

  const handleEdit = (c) => {
    setEditId(c.id);
    setForm({ name: c.name, platform: c.platform, start_date: c.start_date, end_date: c.end_date || '', budget: String(c.budget), spend: String(c.spend), leads_generated: String(c.leads_generated), conversions: String(c.conversions), notes: c.notes || '' });
    setShowAdd(true);
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/ad-campaigns/${id}`);
      toast.success('Deleted');
      fetchCampaigns();
    } catch { toast.error('Failed'); }
  };

  const totalSpend = campaigns.reduce((s, c) => s + c.spend, 0);
  const totalLeads = campaigns.reduce((s, c) => s + c.leads_generated, 0);
  const totalConversions = campaigns.reduce((s, c) => s + c.conversions, 0);
  const avgCPA = totalConversions > 0 ? Math.round(totalSpend / totalConversions) : 0;

  const chartData = campaigns.map(c => ({
    name: c.name.length > 15 ? c.name.slice(0, 15) + '...' : c.name,
    Spend: c.spend,
    Conversions: c.conversions,
  }));

  return (
    <div className="space-y-6 animate-fade-in" data-testid="ad-campaigns-page">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight uppercase">Ad Campaigns</h1>
          <p className="text-sm text-muted-foreground mt-1">{campaigns.length} campaigns tracked</p>
        </div>
        <Button onClick={() => { setEditId(null); setForm({ name: '', platform: '', start_date: new Date().toISOString().split('T')[0], end_date: '', budget: '', spend: '0', leads_generated: '0', conversions: '0', notes: '' }); setShowAdd(true); }} className="shadow-[0_0_10px_rgba(249,115,22,0.2)]" data-testid="add-campaign-btn">
          <Plus className="w-4 h-4 mr-2" /> New Campaign
        </Button>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="kpi-card border-border"><CardContent className="p-5">
          <div className="flex items-start justify-between mb-2"><span className="text-xs font-medium tracking-wide uppercase text-muted-foreground">Total Spend</span><DollarSign className="w-4 h-4 text-red-400" /></div>
          <p className="font-heading text-2xl font-bold tracking-tight">Rs.{totalSpend.toLocaleString()}</p>
        </CardContent></Card>
        <Card className="kpi-card border-border"><CardContent className="p-5">
          <div className="flex items-start justify-between mb-2"><span className="text-xs font-medium tracking-wide uppercase text-muted-foreground">Total Leads</span><Target className="w-4 h-4 text-blue-400" /></div>
          <p className="font-heading text-2xl font-bold tracking-tight">{totalLeads}</p>
        </CardContent></Card>
        <Card className="kpi-card border-border"><CardContent className="p-5">
          <div className="flex items-start justify-between mb-2"><span className="text-xs font-medium tracking-wide uppercase text-muted-foreground">Conversions</span><TrendingUp className="w-4 h-4 text-green-400" /></div>
          <p className="font-heading text-2xl font-bold tracking-tight">{totalConversions}</p>
        </CardContent></Card>
        <Card className="kpi-card border-border"><CardContent className="p-5">
          <div className="flex items-start justify-between mb-2"><span className="text-xs font-medium tracking-wide uppercase text-muted-foreground">Avg CPA</span><Megaphone className="w-4 h-4 text-primary" /></div>
          <p className="font-heading text-2xl font-bold tracking-tight">Rs.{avgCPA.toLocaleString()}</p>
        </CardContent></Card>
      </div>

      {/* Chart */}
      {chartData.length > 0 && (
        <Card className="border-border">
          <CardHeader className="pb-2"><CardTitle className="font-heading text-base font-semibold tracking-wide uppercase">Campaign Performance</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(240 4% 16%)" />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#A1A1AA' }} />
                <YAxis tick={{ fontSize: 10, fill: '#A1A1AA' }} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="Spend" fill="#EF4444" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Conversions" fill="#22C55E" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Table */}
      <Card className="border-border" data-testid="campaigns-table-card">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-xs">Campaign</TableHead>
                <TableHead className="text-xs">Platform</TableHead>
                <TableHead className="text-xs">Budget</TableHead>
                <TableHead className="text-xs">Spend</TableHead>
                <TableHead className="text-xs">Leads</TableHead>
                <TableHead className="text-xs">Conv.</TableHead>
                <TableHead className="text-xs">CPA</TableHead>
                <TableHead className="text-xs">Conv %</TableHead>
                <TableHead className="text-xs w-16"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {campaigns.map(c => (
                <TableRow key={c.id}>
                  <TableCell className="text-sm font-medium">{c.name}</TableCell>
                  <TableCell><Badge variant="outline" className="text-[10px] bg-blue-500/10 text-blue-400 border-blue-500/20">{c.platform}</Badge></TableCell>
                  <TableCell className="text-sm">Rs.{c.budget?.toLocaleString()}</TableCell>
                  <TableCell className="text-sm text-red-400">Rs.{c.spend?.toLocaleString()}</TableCell>
                  <TableCell className="text-sm">{c.leads_generated}</TableCell>
                  <TableCell className="text-sm text-green-400">{c.conversions}</TableCell>
                  <TableCell className="text-sm font-medium">Rs.{c.cpa || 0}</TableCell>
                  <TableCell className="text-sm">{c.conversion_rate || 0}%</TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-muted-foreground hover:text-primary" onClick={() => handleEdit(c)}><Edit className="w-3.5 h-3.5" /></Button>
                      <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive" onClick={() => handleDelete(c.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {campaigns.length === 0 && <TableRow><TableCell colSpan={9} className="text-center py-8 text-sm text-muted-foreground">No campaigns yet</TableCell></TableRow>}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Add/Edit Dialog */}
      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent className="bg-card border-border" data-testid="campaign-dialog">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl font-bold tracking-tight uppercase">{editId ? 'Edit' : 'New'} Campaign</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs uppercase tracking-wide text-muted-foreground">Campaign Name *</Label>
                <Input value={form.name} onChange={(e) => setForm({...form, name: e.target.value})} className="bg-secondary" data-testid="campaign-name" />
              </div>
              <div className="space-y-2">
                <Label className="text-xs uppercase tracking-wide text-muted-foreground">Platform *</Label>
                <Select value={form.platform} onValueChange={(v) => setForm({...form, platform: v})}>
                  <SelectTrigger className="bg-secondary"><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>{PLATFORMS.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs uppercase tracking-wide text-muted-foreground">Start Date</Label>
                <Input type="date" value={form.start_date} onChange={(e) => setForm({...form, start_date: e.target.value})} className="bg-secondary" />
              </div>
              <div className="space-y-2">
                <Label className="text-xs uppercase tracking-wide text-muted-foreground">End Date</Label>
                <Input type="date" value={form.end_date} onChange={(e) => setForm({...form, end_date: e.target.value})} className="bg-secondary" />
              </div>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="space-y-2">
                <Label className="text-xs uppercase tracking-wide text-muted-foreground">Budget (Rs.) *</Label>
                <Input type="number" value={form.budget} onChange={(e) => setForm({...form, budget: e.target.value})} className="bg-secondary" data-testid="campaign-budget" />
              </div>
              <div className="space-y-2">
                <Label className="text-xs uppercase tracking-wide text-muted-foreground">Spend (Rs.)</Label>
                <Input type="number" value={form.spend} onChange={(e) => setForm({...form, spend: e.target.value})} className="bg-secondary" />
              </div>
              <div className="space-y-2">
                <Label className="text-xs uppercase tracking-wide text-muted-foreground">Leads</Label>
                <Input type="number" value={form.leads_generated} onChange={(e) => setForm({...form, leads_generated: e.target.value})} className="bg-secondary" />
              </div>
              <div className="space-y-2">
                <Label className="text-xs uppercase tracking-wide text-muted-foreground">Conversions</Label>
                <Input type="number" value={form.conversions} onChange={(e) => setForm({...form, conversions: e.target.value})} className="bg-secondary" />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setShowAdd(false)}>Cancel</Button>
            <Button onClick={handleSave} data-testid="save-campaign-btn">{editId ? 'Update' : 'Create'} Campaign</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
