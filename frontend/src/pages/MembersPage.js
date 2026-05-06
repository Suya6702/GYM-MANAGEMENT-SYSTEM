import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Search, Plus, UserPlus, Filter, Phone, Mail } from 'lucide-react';
import { toast } from 'sonner';

export default function MembersPage() {
  const [members, setMembers] = useState([]);
  const [plans, setPlans] = useState([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ full_name: '', mobile_number: '', email: '', gender: 'Male', membership_plan_id: '', membership_start_date: '' });

  const fetchMembers = async () => {
    try {
      const params = {};
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;
      const res = await api.get('/members', { params });
      setMembers(res.data.members);
      setTotal(res.data.total);
    } catch (err) {
      toast.error('Failed to load members');
    }
    setLoading(false);
  };

  const fetchPlans = async () => {
    try {
      const res = await api.get('/membership-plans');
      setPlans(res.data);
    } catch (err) { console.error('Failed to load plans:', err); }
  };

  useEffect(() => { fetchPlans(); }, []);
  useEffect(() => { const t = setTimeout(fetchMembers, 300); return () => clearTimeout(t); }, [search, statusFilter]);

  const handleAdd = async () => {
    if (!form.full_name || !form.mobile_number) {
      toast.error('Name and phone are required');
      return;
    }
    try {
      await api.post('/members', {
        ...form,
        membership_start_date: form.membership_start_date || new Date().toISOString().split('T')[0]
      });
      toast.success('Member added');
      setShowAdd(false);
      setForm({ full_name: '', mobile_number: '', email: '', gender: 'Male', membership_plan_id: '', membership_start_date: '' });
      fetchMembers();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to add member');
    }
  };

  const statusBadge = (status) => {
    const cls = {
      Active: 'bg-green-500/10 text-green-400 border-green-500/20',
      Expired: 'bg-red-500/10 text-red-400 border-red-500/20',
      Suspended: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20',
      Pending: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
    };
    return <Badge variant="outline" className={`${cls[status] || ''} text-xs`}>{status}</Badge>;
  };

  const getDaysText = (endDate) => {
    if (!endDate) return '-';
    const diff = Math.ceil((new Date(endDate) - new Date()) / 86400000);
    if (diff < 0) return `${Math.abs(diff)}d overdue`;
    if (diff === 0) return 'Today';
    return `${diff}d left`;
  };

  return (
    <div className="space-y-6 animate-fade-in" data-testid="members-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight uppercase">Members</h1>
          <p className="text-sm text-muted-foreground mt-1">{total} total members</p>
        </div>
        <Button onClick={() => setShowAdd(true)} className="shadow-[0_0_10px_rgba(249,115,22,0.2)]" data-testid="add-member-btn">
          <UserPlus className="w-4 h-4 mr-2" /> Add Member
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search by name, phone or ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 bg-secondary"
            data-testid="member-search-input"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[160px] bg-secondary" data-testid="status-filter">
            <Filter className="w-3.5 h-3.5 mr-2" />
            <SelectValue placeholder="All Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="Active">Active</SelectItem>
            <SelectItem value="Expired">Expired</SelectItem>
            <SelectItem value="Pending">Pending</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <Card className="border-border" data-testid="members-table-card">
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center h-40">
              <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : members.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-40 text-muted-foreground">
              <p className="text-sm">No members found</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">Member</TableHead>
                  <TableHead className="text-xs hidden md:table-cell">Contact</TableHead>
                  <TableHead className="text-xs">Plan</TableHead>
                  <TableHead className="text-xs">Expiry</TableHead>
                  <TableHead className="text-xs">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {members.map((m) => (
                  <TableRow key={m.id} className="group">
                    <TableCell>
                      <Link to={`/members/${m.id}`} className="font-medium text-sm hover:text-primary transition-colors" data-testid={`member-link-${m.id}`}>
                        {m.full_name}
                      </Link>
                      <p className="text-xs text-muted-foreground md:hidden">{m.mobile_number}</p>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1"><Phone className="w-3 h-3" />{m.mobile_number}</span>
                        {m.email && <span className="flex items-center gap-1"><Mail className="w-3 h-3" />{m.email}</span>}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">{m.plan_name || '-'}</TableCell>
                    <TableCell className="text-sm">{getDaysText(m.membership_end_date)}</TableCell>
                    <TableCell>{statusBadge(m.membership_status)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Add Member Dialog */}
      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent className="bg-card border-border" data-testid="add-member-dialog">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl font-bold tracking-tight uppercase">Add New Member</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs uppercase tracking-wide text-muted-foreground">Full Name *</Label>
                <Input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="bg-secondary" data-testid="add-member-name" />
              </div>
              <div className="space-y-2">
                <Label className="text-xs uppercase tracking-wide text-muted-foreground">Phone *</Label>
                <Input value={form.mobile_number} onChange={(e) => setForm({ ...form, mobile_number: e.target.value })} className="bg-secondary" data-testid="add-member-phone" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs uppercase tracking-wide text-muted-foreground">Email</Label>
                <Input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="bg-secondary" />
              </div>
              <div className="space-y-2">
                <Label className="text-xs uppercase tracking-wide text-muted-foreground">Gender</Label>
                <Select value={form.gender} onValueChange={(v) => setForm({ ...form, gender: v })}>
                  <SelectTrigger className="bg-secondary"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Male">Male</SelectItem>
                    <SelectItem value="Female">Female</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs uppercase tracking-wide text-muted-foreground">Plan</Label>
                <Select value={form.membership_plan_id} onValueChange={(v) => setForm({ ...form, membership_plan_id: v })}>
                  <SelectTrigger className="bg-secondary" data-testid="add-member-plan"><SelectValue placeholder="Select plan" /></SelectTrigger>
                  <SelectContent>
                    {plans.map((p) => (
                      <SelectItem key={p.id} value={p.id}>{p.name} - Rs.{p.price}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="text-xs uppercase tracking-wide text-muted-foreground">Start Date</Label>
                <Input type="date" value={form.membership_start_date} onChange={(e) => setForm({ ...form, membership_start_date: e.target.value })} className="bg-secondary" />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setShowAdd(false)}>Cancel</Button>
            <Button onClick={handleAdd} data-testid="confirm-add-member-btn">Add Member</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
