import React, { useState, useEffect } from 'react';
import api from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { UserPlus, Gift, Check } from 'lucide-react';
import { toast } from 'sonner';

export default function ReferralsPage() {
  const [referrals, setReferrals] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ referrer_member_id: '', referred_name: '', referred_phone: '' });

  const fetchData = async () => {
    try {
      const [refRes, memRes] = await Promise.all([
        api.get('/referrals'),
        api.get('/members', { params: { limit: 200 } }),
      ]);
      setReferrals(refRes.data);
      setMembers(memRes.data.members);
    } catch (err) {
      toast.error('Failed to load referrals');
    }
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const handleAdd = async () => {
    if (!form.referrer_member_id || !form.referred_name || !form.referred_phone) {
      toast.error('All fields are required');
      return;
    }
    try {
      await api.post('/referrals', form);
      toast.success('Referral tracked');
      setShowAdd(false);
      setForm({ referrer_member_id: '', referred_name: '', referred_phone: '' });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed');
    }
  };

  const handleConvert = async (refId) => {
    // For simplicity, we mark as converted without linking a specific member
    try {
      await api.put(`/referrals/${refId}/convert?member_id=manual`);
      toast.success('Marked as converted');
      fetchData();
    } catch (err) {
      toast.error('Failed');
    }
  };

  const totalReferrals = referrals.length;
  const converted = referrals.filter(r => r.converted).length;
  const pending = referrals.filter(r => !r.converted).length;
  const convRate = totalReferrals > 0 ? Math.round((converted / totalReferrals) * 100) : 0;

  return (
    <div className="space-y-6 animate-fade-in" data-testid="referrals-page">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight uppercase">Referral Program</h1>
          <p className="text-sm text-muted-foreground mt-1">Track member referrals and conversions</p>
        </div>
        <Button onClick={() => setShowAdd(true)} className="shadow-[0_0_10px_rgba(249,115,22,0.2)]" data-testid="add-referral-btn">
          <Gift className="w-4 h-4 mr-2" /> Track Referral
        </Button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="kpi-card border-border"><CardContent className="p-5">
          <span className="text-xs font-medium tracking-wide uppercase text-muted-foreground">Total Referrals</span>
          <p className="font-heading text-2xl font-bold tracking-tight mt-2">{totalReferrals}</p>
        </CardContent></Card>
        <Card className="kpi-card border-border"><CardContent className="p-5">
          <span className="text-xs font-medium tracking-wide uppercase text-muted-foreground">Converted</span>
          <p className="font-heading text-2xl font-bold tracking-tight mt-2 text-green-400">{converted}</p>
        </CardContent></Card>
        <Card className="kpi-card border-border"><CardContent className="p-5">
          <span className="text-xs font-medium tracking-wide uppercase text-muted-foreground">Pending</span>
          <p className="font-heading text-2xl font-bold tracking-tight mt-2 text-yellow-400">{pending}</p>
        </CardContent></Card>
        <Card className="kpi-card border-border"><CardContent className="p-5">
          <span className="text-xs font-medium tracking-wide uppercase text-muted-foreground">Conversion Rate</span>
          <p className="font-heading text-2xl font-bold tracking-tight mt-2">{convRate}%</p>
        </CardContent></Card>
      </div>

      {/* Table */}
      <Card className="border-border">
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center h-40"><div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">Date</TableHead>
                  <TableHead className="text-xs">Referred By</TableHead>
                  <TableHead className="text-xs">Referred Person</TableHead>
                  <TableHead className="text-xs">Phone</TableHead>
                  <TableHead className="text-xs">Status</TableHead>
                  <TableHead className="text-xs w-10"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {referrals.map(r => (
                  <TableRow key={r.id}>
                    <TableCell className="text-sm">{r.date}</TableCell>
                    <TableCell className="text-sm font-medium text-primary">{r.referrer_name}</TableCell>
                    <TableCell className="text-sm">{r.referred_name}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{r.referred_phone}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={`text-xs ${r.converted ? 'bg-green-500/10 text-green-400 border-green-500/20' : 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20'}`}>
                        {r.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {!r.converted && (
                        <Button variant="ghost" size="sm" className="h-7 text-xs text-green-400 hover:bg-green-500/10" onClick={() => handleConvert(r.id)}>
                          <Check className="w-3 h-3 mr-1" />Convert
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
                {referrals.length === 0 && <TableRow><TableCell colSpan={6} className="text-center py-8 text-sm text-muted-foreground">No referrals tracked yet</TableCell></TableRow>}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Add Dialog */}
      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent className="bg-card border-border">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl font-bold tracking-tight uppercase">Track Referral</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label className="text-xs uppercase tracking-wide text-muted-foreground">Referred By (Existing Member) *</Label>
              <Select value={form.referrer_member_id} onValueChange={(v) => setForm({...form, referrer_member_id: v})}>
                <SelectTrigger className="bg-secondary" data-testid="referral-referrer"><SelectValue placeholder="Select member" /></SelectTrigger>
                <SelectContent>
                  {members.map(m => <SelectItem key={m.id} value={m.id}>{m.full_name} — {m.mobile_number}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs uppercase tracking-wide text-muted-foreground">Referred Person Name *</Label>
                <Input value={form.referred_name} onChange={(e) => setForm({...form, referred_name: e.target.value})} className="bg-secondary" data-testid="referral-name" />
              </div>
              <div className="space-y-2">
                <Label className="text-xs uppercase tracking-wide text-muted-foreground">Phone *</Label>
                <Input value={form.referred_phone} onChange={(e) => setForm({...form, referred_phone: e.target.value})} className="bg-secondary" data-testid="referral-phone" />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setShowAdd(false)}>Cancel</Button>
            <Button onClick={handleAdd} data-testid="confirm-referral-btn">Track Referral</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
