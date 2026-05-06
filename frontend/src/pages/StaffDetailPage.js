import React, { useState, useEffect, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { ArrowLeft, CalendarCheck, IndianRupee, Clock, Plus, Calculator, Check } from 'lucide-react';
import { toast } from 'sonner';

export default function StaffDetailPage() {
  const { id } = useParams();
  const [staff, setStaff] = useState(null);
  const [attendance, setAttendance] = useState([]);
  const [advances, setAdvances] = useState([]);
  const [salaryRecords, setSalaryRecords] = useState([]);
  const [salaryPreview, setSalaryPreview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });
  const [showAdvance, setShowAdvance] = useState(false);
  const [advForm, setAdvForm] = useState({ amount: '', reason: '' });
  const [attDate, setAttDate] = useState(new Date().toISOString().split('T')[0]);
  const [attStatus, setAttStatus] = useState('Present');

  useEffect(() => {
    const load = async () => {
      try {
        const [sRes, attRes, advRes, srRes] = await Promise.all([
          api.get(`/staff/${id}`),
          api.get(`/staff/${id}/attendance`, { params: { month: selectedMonth } }),
          api.get(`/staff/${id}/advances`),
          api.get(`/staff/${id}/salary-records`),
        ]);
        setStaff(sRes.data);
        setAttendance(attRes.data);
        setAdvances(advRes.data);
        setSalaryRecords(srRes.data);
      } catch (err) {
        toast.error('Failed to load staff details');
      }
      setLoading(false);
    };
    load();
  }, [id, selectedMonth]);

  const markAttendance = async () => {
    try {
      await api.post(`/staff/${id}/attendance`, { date: attDate, status: attStatus });
      toast.success(`Marked ${attStatus}`);
      const res = await api.get(`/staff/${id}/attendance`, { params: { month: selectedMonth } });
      setAttendance(res.data);
    } catch (err) {
      toast.error('Failed to mark attendance');
    }
  };

  const computeSalary = async () => {
    try {
      const res = await api.get(`/staff/${id}/salary/compute`, { params: { month: selectedMonth } });
      setSalaryPreview(res.data);
    } catch (err) {
      toast.error('Failed to compute salary');
    }
  };

  const disburseSalary = async () => {
    try {
      await api.post(`/staff/${id}/salary/disburse?month=${selectedMonth}`);
      toast.success('Salary disbursed');
      setSalaryPreview(null);
      const srRes = await api.get(`/staff/${id}/salary-records`);
      setSalaryRecords(srRes.data);
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to disburse');
    }
  };

  const addAdvance = async () => {
    if (!advForm.amount) { toast.error('Amount required'); return; }
    try {
      await api.post(`/staff/${id}/advances`, { amount: parseFloat(advForm.amount), reason: advForm.reason });
      toast.success('Advance recorded');
      setShowAdvance(false);
      setAdvForm({ amount: '', reason: '' });
      const res = await api.get(`/staff/${id}/advances`);
      setAdvances(res.data);
    } catch (err) {
      toast.error('Failed to record advance');
    }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>;
  if (!staff) return <div className="text-center py-20 text-muted-foreground">Staff not found</div>;

  const presentCount = attendance.filter(a => a.status === 'Present').length;
  const absentCount = attendance.filter(a => a.status === 'Absent').length;
  const halfDayCount = attendance.filter(a => a.status === 'Half-day').length;
  const outstandingAdvances = advances.filter(a => !a.deducted).reduce((s, a) => s + a.amount, 0);

  return (
    <div className="space-y-6 animate-fade-in" data-testid="staff-detail-page">
      <Link to="/staff" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back to Staff
      </Link>

      {/* Staff Info */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="border-border">
          <CardContent className="p-6">
            <div className="flex items-center gap-4 mb-5">
              <div className="w-14 h-14 rounded-full bg-primary/15 flex items-center justify-center text-primary font-heading text-xl font-bold">{staff.full_name?.charAt(0)}</div>
              <div>
                <h2 className="font-heading text-xl font-bold tracking-tight">{staff.full_name}</h2>
                <Badge variant="outline" className="text-xs bg-blue-500/10 text-blue-400 border-blue-500/20 mt-1">{staff.role}</Badge>
              </div>
            </div>
            <div className="space-y-2 text-sm text-muted-foreground">
              <p>Phone: {staff.mobile_number}</p>
              <p>Type: {staff.employment_type}</p>
              <p>Joined: {staff.date_of_joining}</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardContent className="p-6">
            <h3 className="font-heading text-base font-semibold tracking-wide uppercase mb-4">Salary Info</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">Base Salary</span><span className="font-medium">Rs.{staff.base_salary?.toLocaleString()}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Salary Day</span><span>{staff.salary_day}th of month</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Outstanding Advances</span><span className="text-yellow-400">Rs.{outstandingAdvances.toLocaleString()}</span></div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardContent className="p-6">
            <h3 className="font-heading text-base font-semibold tracking-wide uppercase mb-4">Attendance ({selectedMonth})</h3>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 rounded-md bg-green-500/10"><p className="text-lg font-heading font-bold text-green-400">{presentCount}</p><p className="text-[10px] text-muted-foreground uppercase">Present</p></div>
              <div className="p-3 rounded-md bg-red-500/10"><p className="text-lg font-heading font-bold text-red-400">{absentCount}</p><p className="text-[10px] text-muted-foreground uppercase">Absent</p></div>
              <div className="p-3 rounded-md bg-yellow-500/10"><p className="text-lg font-heading font-bold text-yellow-400">{halfDayCount}</p><p className="text-[10px] text-muted-foreground uppercase">Half Day</p></div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="attendance" className="space-y-4">
        <TabsList className="bg-secondary">
          <TabsTrigger value="attendance" data-testid="tab-attendance"><CalendarCheck className="w-3.5 h-3.5 mr-1.5" />Attendance</TabsTrigger>
          <TabsTrigger value="salary" data-testid="tab-salary"><IndianRupee className="w-3.5 h-3.5 mr-1.5" />Salary</TabsTrigger>
          <TabsTrigger value="advances" data-testid="tab-advances"><Clock className="w-3.5 h-3.5 mr-1.5" />Advances</TabsTrigger>
        </TabsList>

        <TabsContent value="attendance" className="space-y-4">
          {/* Mark Attendance */}
          <Card className="border-border border-primary/20">
            <CardContent className="p-4 flex flex-wrap gap-3 items-end">
              <div className="space-y-1">
                <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">Date</Label>
                <Input type="date" value={attDate} onChange={(e) => setAttDate(e.target.value)} className="bg-secondary w-40 h-9" data-testid="att-date" />
              </div>
              <div className="space-y-1">
                <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">Status</Label>
                <Select value={attStatus} onValueChange={setAttStatus}>
                  <SelectTrigger className="bg-secondary w-32 h-9"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Present">Present</SelectItem>
                    <SelectItem value="Absent">Absent</SelectItem>
                    <SelectItem value="Half-day">Half Day</SelectItem>
                    <SelectItem value="Leave">Leave</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button size="sm" onClick={markAttendance} data-testid="mark-attendance-btn"><Check className="w-3.5 h-3.5 mr-1.5" />Mark</Button>
              <div className="ml-auto space-y-1">
                <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">Month</Label>
                <Input type="month" value={selectedMonth} onChange={(e) => setSelectedMonth(e.target.value)} className="bg-secondary w-40 h-9" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-border">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-xs">Date</TableHead>
                    <TableHead className="text-xs">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {attendance.map((a) => (
                    <TableRow key={a.id || a.date}>
                      <TableCell className="text-sm">{a.date}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={`text-xs ${a.status === 'Present' ? 'bg-green-500/10 text-green-400 border-green-500/20' : a.status === 'Absent' ? 'bg-red-500/10 text-red-400 border-red-500/20' : 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20'}`}>
                          {a.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                  {attendance.length === 0 && <TableRow><TableCell colSpan={2} className="text-center py-8 text-sm text-muted-foreground">No records</TableCell></TableRow>}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="salary" className="space-y-4">
          <div className="flex gap-3 items-end">
            <Button size="sm" onClick={computeSalary} data-testid="compute-salary-btn"><Calculator className="w-3.5 h-3.5 mr-1.5" />Compute for {selectedMonth}</Button>
          </div>

          {salaryPreview && (
            <Card className="border-border border-primary/30" data-testid="salary-preview">
              <CardHeader className="pb-2">
                <CardTitle className="font-heading text-base font-semibold tracking-wide uppercase">Salary Preview — {salaryPreview.month}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex justify-between"><span className="text-muted-foreground">Base Salary</span><span>Rs.{salaryPreview.base_salary?.toLocaleString()}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Working Days</span><span>{salaryPreview.working_days}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Present Days</span><span>{salaryPreview.effective_days}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Computed Salary</span><span>Rs.{salaryPreview.computed_salary?.toLocaleString()}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Advance Deductions</span><span className="text-red-400">-Rs.{salaryPreview.total_advances?.toLocaleString()}</span></div>
                <div className="flex justify-between font-bold text-base border-t border-border pt-3 mt-3">
                  <span>Net Payable</span><span className="text-primary">Rs.{salaryPreview.net_payable?.toLocaleString()}</span>
                </div>
                <Button className="w-full mt-3" onClick={disburseSalary} data-testid="disburse-salary-btn">Approve & Disburse</Button>
              </CardContent>
            </Card>
          )}

          <Card className="border-border">
            <CardHeader className="pb-2"><CardTitle className="font-heading text-sm font-semibold tracking-wide uppercase">Salary History</CardTitle></CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-xs">Month</TableHead>
                    <TableHead className="text-xs">Net Paid</TableHead>
                    <TableHead className="text-xs">Date</TableHead>
                    <TableHead className="text-xs">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {salaryRecords.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="text-sm">{r.month}</TableCell>
                      <TableCell className="text-sm font-medium">Rs.{r.net_payable?.toLocaleString()}</TableCell>
                      <TableCell className="text-sm">{r.disbursed_date}</TableCell>
                      <TableCell><Badge variant="outline" className="text-xs bg-green-500/10 text-green-400 border-green-500/20">{r.status}</Badge></TableCell>
                    </TableRow>
                  ))}
                  {salaryRecords.length === 0 && <TableRow><TableCell colSpan={4} className="text-center py-8 text-sm text-muted-foreground">No salary records</TableCell></TableRow>}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="advances" className="space-y-4">
          <Button size="sm" onClick={() => setShowAdvance(true)} data-testid="add-advance-btn"><Plus className="w-3.5 h-3.5 mr-1.5" />Record Advance</Button>
          <Card className="border-border">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-xs">Date</TableHead>
                    <TableHead className="text-xs">Amount</TableHead>
                    <TableHead className="text-xs">Reason</TableHead>
                    <TableHead className="text-xs">Deducted</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {advances.map((a) => (
                    <TableRow key={a.id}>
                      <TableCell className="text-sm">{a.date}</TableCell>
                      <TableCell className="text-sm font-medium">Rs.{a.amount?.toLocaleString()}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{a.reason || '-'}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={`text-xs ${a.deducted ? 'bg-green-500/10 text-green-400 border-green-500/20' : 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20'}`}>
                          {a.deducted ? 'Yes' : 'Pending'}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                  {advances.length === 0 && <TableRow><TableCell colSpan={4} className="text-center py-8 text-sm text-muted-foreground">No advances</TableCell></TableRow>}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Advance Dialog */}
      <Dialog open={showAdvance} onOpenChange={setShowAdvance}>
        <DialogContent className="bg-card border-border">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl font-bold tracking-tight uppercase">Record Advance</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label className="text-xs uppercase tracking-wide text-muted-foreground">Amount (Rs.) *</Label>
              <Input type="number" value={advForm.amount} onChange={(e) => setAdvForm({ ...advForm, amount: e.target.value })} className="bg-secondary" data-testid="advance-amount" />
            </div>
            <div className="space-y-2">
              <Label className="text-xs uppercase tracking-wide text-muted-foreground">Reason</Label>
              <Input value={advForm.reason} onChange={(e) => setAdvForm({ ...advForm, reason: e.target.value })} className="bg-secondary" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setShowAdvance(false)}>Cancel</Button>
            <Button onClick={addAdvance} data-testid="confirm-advance-btn">Record</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
