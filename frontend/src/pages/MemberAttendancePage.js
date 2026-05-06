import React, { useState, useEffect } from 'react';
import api from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { LogIn, LogOut, Users, Clock, BarChart3 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { toast } from 'sonner';

export default function MemberAttendancePage() {
  const [attendance, setAttendance] = useState([]);
  const [utilization, setUtilization] = useState(null);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [searchId, setSearchId] = useState('');
  const [members, setMembers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      const [attRes, utilRes, memRes] = await Promise.all([
        api.get('/member-attendance', { params: { date } }),
        api.get('/gym-utilization'),
        api.get('/members', { params: { search, limit: 50 } }),
      ]);
      setAttendance(attRes.data.entries);
      setUtilization(utilRes.data);
      setMembers(memRes.data.members);
    } catch (err) {
      toast.error('Failed to load');
    }
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, [date]);
  useEffect(() => {
    const t = setTimeout(async () => {
      try {
        const res = await api.get('/members', { params: { search, limit: 50 } });
        setMembers(res.data.members);
      } catch (err) { console.error('Member search failed:', err); }
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const handleCheckIn = async (memberId) => {
    try {
      await api.post(`/members/${memberId}/check-in`);
      toast.success('Checked in');
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed');
    }
  };

  const handleCheckOut = async (memberId) => {
    try {
      await api.post(`/members/${memberId}/check-out`);
      toast.success('Checked out');
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed');
    }
  };

  const checkedInIds = new Set(attendance.filter(a => !a.check_out).map(a => a.member_id));

  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    return (
      <div className="bg-zinc-900/95 border border-zinc-800 rounded-md px-3 py-2 text-xs shadow-xl">
        <p className="text-muted-foreground">{label}</p>
        <p className="font-medium text-primary">{payload[0].value} visits</p>
      </div>
    );
  };

  return (
    <div className="space-y-6 animate-fade-in" data-testid="member-attendance-page">
      <h1 className="font-heading text-2xl font-bold tracking-tight uppercase">Member Check-In / Check-Out</h1>

      {/* Utilization Summary */}
      {utilization && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="kpi-card border-border"><CardContent className="p-5">
            <div className="flex items-start justify-between mb-2"><span className="text-xs font-medium tracking-wide uppercase text-muted-foreground">Currently In</span><Users className="w-4 h-4 text-green-400" /></div>
            <p className="font-heading text-2xl font-bold tracking-tight text-green-400">{utilization.currently_present}</p>
          </CardContent></Card>
          <Card className="kpi-card border-border"><CardContent className="p-5">
            <div className="flex items-start justify-between mb-2"><span className="text-xs font-medium tracking-wide uppercase text-muted-foreground">Total Visits Today</span><LogIn className="w-4 h-4 text-blue-400" /></div>
            <p className="font-heading text-2xl font-bold tracking-tight">{utilization.total_visits_today}</p>
          </CardContent></Card>
          <Card className="kpi-card border-border"><CardContent className="p-5">
            <div className="flex items-start justify-between mb-2"><span className="text-xs font-medium tracking-wide uppercase text-muted-foreground">Active Members</span><Users className="w-4 h-4 text-primary" /></div>
            <p className="font-heading text-2xl font-bold tracking-tight">{utilization.active_members}</p>
          </CardContent></Card>
          <Card className="kpi-card border-border"><CardContent className="p-5">
            <div className="flex items-start justify-between mb-2"><span className="text-xs font-medium tracking-wide uppercase text-muted-foreground">Utilization</span><BarChart3 className="w-4 h-4 text-yellow-400" /></div>
            <p className="font-heading text-2xl font-bold tracking-tight">{utilization.utilization_pct}%</p>
          </CardContent></Card>
        </div>
      )}

      {/* Hourly Chart */}
      {utilization?.hourly_distribution?.length > 0 && (
        <Card className="border-border">
          <CardHeader className="pb-2"><CardTitle className="font-heading text-base font-semibold tracking-wide uppercase">Hourly Check-ins Today</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={utilization.hourly_distribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(240 4% 16%)" />
                <XAxis dataKey="hour" tick={{ fontSize: 10, fill: '#A1A1AA' }} />
                <YAxis tick={{ fontSize: 10, fill: '#A1A1AA' }} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="count" fill="#F97316" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Quick Check-in */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border-border border-primary/20" data-testid="quick-checkin-card">
          <CardHeader className="pb-2"><CardTitle className="font-heading text-base font-semibold tracking-wide uppercase">Quick Check-In/Out</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <Input placeholder="Search member..." value={search} onChange={(e) => setSearch(e.target.value)} className="bg-secondary" data-testid="checkin-search" />
            <div className="space-y-1 max-h-[300px] overflow-y-auto">
              {members.map(m => {
                const isIn = checkedInIds.has(m.id);
                return (
                  <div key={m.id} className="flex items-center justify-between py-2 px-3 rounded-md hover:bg-secondary">
                    <div>
                      <p className="text-sm font-medium">{m.full_name}</p>
                      <p className="text-xs text-muted-foreground">{m.mobile_number}</p>
                    </div>
                    {isIn ? (
                      <Button size="sm" variant="outline" className="h-7 text-xs border-red-500/30 text-red-400 hover:bg-red-500/10" onClick={() => handleCheckOut(m.id)} data-testid={`checkout-${m.id}`}>
                        <LogOut className="w-3 h-3 mr-1" /> Out
                      </Button>
                    ) : (
                      <Button size="sm" className="h-7 text-xs" onClick={() => handleCheckIn(m.id)} data-testid={`checkin-${m.id}`}>
                        <LogIn className="w-3 h-3 mr-1" /> In
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Today's Log */}
        <Card className="border-border">
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="font-heading text-base font-semibold tracking-wide uppercase">Attendance Log</CardTitle>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="bg-secondary w-40 h-8 text-xs" />
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">Member</TableHead>
                  <TableHead className="text-xs">In</TableHead>
                  <TableHead className="text-xs">Out</TableHead>
                  <TableHead className="text-xs">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {attendance.map(a => (
                  <TableRow key={a.id}>
                    <TableCell className="text-sm font-medium">{a.member_name}</TableCell>
                    <TableCell className="text-sm text-green-400">{a.check_in ? new Date(a.check_in).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'}) : '-'}</TableCell>
                    <TableCell className="text-sm text-red-400">{a.check_out ? new Date(a.check_out).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'}) : '-'}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={`text-[10px] ${a.check_out ? 'bg-muted text-muted-foreground' : 'bg-green-500/10 text-green-400 border-green-500/20'}`}>
                        {a.check_out ? 'Left' : 'In Gym'}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
                {attendance.length === 0 && <TableRow><TableCell colSpan={4} className="text-center py-8 text-sm text-muted-foreground">No check-ins for this date</TableCell></TableRow>}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
