import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { UserPlus, Phone, IndianRupee, Calendar, Eye } from 'lucide-react';
import { toast } from 'sonner';

const ROLES = ['Trainer', 'Manager', 'Front Desk', 'Cleaner', 'Other'];

export default function StaffPage() {
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ full_name: '', mobile_number: '', email: '', role: 'Trainer', employment_type: 'Full-time', base_salary: '', salary_day: '1', date_of_joining: '' });

  const fetchStaff = async () => {
    try {
      const res = await api.get('/staff');
      setStaff(res.data);
    } catch (err) {
      toast.error('Failed to load staff');
    }
    setLoading(false);
  };

  useEffect(() => { fetchStaff(); }, []);

  const handleAdd = async () => {
    if (!form.full_name || !form.mobile_number) { toast.error('Name and phone are required'); return; }
    try {
      await api.post('/staff', { ...form, base_salary: parseFloat(form.base_salary || 0), salary_day: parseInt(form.salary_day || 1) });
      toast.success('Staff added');
      setShowAdd(false);
      setForm({ full_name: '', mobile_number: '', email: '', role: 'Trainer', employment_type: 'Full-time', base_salary: '', salary_day: '1', date_of_joining: '' });
      fetchStaff();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to add staff');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in" data-testid="staff-page">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight uppercase">Staff Management</h1>
          <p className="text-sm text-muted-foreground mt-1">{staff.length} staff members</p>
        </div>
        <Button onClick={() => setShowAdd(true)} className="shadow-[0_0_10px_rgba(249,115,22,0.2)]" data-testid="add-staff-btn">
          <UserPlus className="w-4 h-4 mr-2" /> Add Staff
        </Button>
      </div>

      {/* Staff Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" data-testid="staff-grid">
        {loading ? (
          <div className="col-span-full flex items-center justify-center h-40"><div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>
        ) : staff.length === 0 ? (
          <div className="col-span-full text-center py-10 text-sm text-muted-foreground">No staff members found</div>
        ) : (
          staff.map((s) => (
            <Card key={s.id} className="border-border hover:border-primary/30 transition-colors group" data-testid={`staff-card-${s.id}`}>
              <CardContent className="p-5">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary/15 flex items-center justify-center text-primary font-heading font-bold">
                      {s.full_name?.charAt(0)}
                    </div>
                    <div>
                      <h3 className="font-medium text-sm">{s.full_name}</h3>
                      <Badge variant="outline" className="text-[10px] mt-0.5 bg-blue-500/10 text-blue-400 border-blue-500/20">{s.role}</Badge>
                    </div>
                  </div>
                  <Badge variant="outline" className={`text-[10px] ${s.status === 'Active' ? 'bg-green-500/10 text-green-400 border-green-500/20' : 'bg-red-500/10 text-red-400 border-red-500/20'}`}>
                    {s.status}
                  </Badge>
                </div>
                <div className="space-y-2 text-xs text-muted-foreground">
                  <div className="flex items-center gap-2"><Phone className="w-3 h-3" />{s.mobile_number}</div>
                  <div className="flex items-center gap-2"><IndianRupee className="w-3 h-3" />Rs.{s.base_salary?.toLocaleString()}/month</div>
                  <div className="flex items-center gap-2"><Calendar className="w-3 h-3" />Joined: {s.date_of_joining}</div>
                </div>
                <div className="mt-4 pt-3 border-t border-border">
                  <Link to={`/staff/${s.id}`}>
                    <Button variant="ghost" size="sm" className="w-full text-xs text-primary hover:bg-primary/10" data-testid={`view-staff-${s.id}`}>
                      <Eye className="w-3 h-3 mr-1.5" /> View Details
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Add Dialog */}
      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent className="bg-card border-border" data-testid="add-staff-dialog">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl font-bold tracking-tight uppercase">Add Staff Member</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs uppercase tracking-wide text-muted-foreground">Full Name *</Label>
                <Input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="bg-secondary" data-testid="staff-name" />
              </div>
              <div className="space-y-2">
                <Label className="text-xs uppercase tracking-wide text-muted-foreground">Phone *</Label>
                <Input value={form.mobile_number} onChange={(e) => setForm({ ...form, mobile_number: e.target.value })} className="bg-secondary" data-testid="staff-phone" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs uppercase tracking-wide text-muted-foreground">Role</Label>
                <Select value={form.role} onValueChange={(v) => setForm({ ...form, role: v })}>
                  <SelectTrigger className="bg-secondary"><SelectValue /></SelectTrigger>
                  <SelectContent>{ROLES.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="text-xs uppercase tracking-wide text-muted-foreground">Employment</Label>
                <Select value={form.employment_type} onValueChange={(v) => setForm({ ...form, employment_type: v })}>
                  <SelectTrigger className="bg-secondary"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Full-time">Full-time</SelectItem>
                    <SelectItem value="Part-time">Part-time</SelectItem>
                    <SelectItem value="Contract">Contract</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs uppercase tracking-wide text-muted-foreground">Base Salary (Rs.)</Label>
                <Input type="number" value={form.base_salary} onChange={(e) => setForm({ ...form, base_salary: e.target.value })} className="bg-secondary" data-testid="staff-salary" />
              </div>
              <div className="space-y-2">
                <Label className="text-xs uppercase tracking-wide text-muted-foreground">Salary Day</Label>
                <Input type="number" min="1" max="28" value={form.salary_day} onChange={(e) => setForm({ ...form, salary_day: e.target.value })} className="bg-secondary" />
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-xs uppercase tracking-wide text-muted-foreground">Joining Date</Label>
              <Input type="date" value={form.date_of_joining} onChange={(e) => setForm({ ...form, date_of_joining: e.target.value })} className="bg-secondary" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setShowAdd(false)}>Cancel</Button>
            <Button onClick={handleAdd} data-testid="confirm-add-staff-btn">Add Staff</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
