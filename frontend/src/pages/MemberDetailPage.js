import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ArrowLeft, User, Phone, Mail, Calendar, Dumbbell, CreditCard, Bell, Plus } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { toast } from 'sonner';

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-zinc-900/95 border border-zinc-800 rounded-md px-3 py-2 text-xs shadow-xl">
      <p className="text-muted-foreground mb-1">{label}</p>
      {payload.map((p) => (
        <p key={p.dataKey || p.name} style={{ color: p.color }} className="font-medium">{p.name}: {p.value}</p>
      ))}
    </div>
  );
};

export default function MemberDetailPage() {
  const { id } = useParams();
  const [member, setMember] = useState(null);
  const [progress, setProgress] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showProgressForm, setShowProgressForm] = useState(false);
  const [pForm, setPForm] = useState({ weight: '', height: '', body_fat_percentage: '', chest: '', waist: '', hips: '', shoulders: '', notes: '' });

  useEffect(() => {
    const load = async () => {
      try {
        const [mRes, progRes, payRes] = await Promise.all([
          api.get(`/members/${id}`),
          api.get(`/members/${id}/progress`),
          api.get('/payments', { params: { member_id: id } }),
        ]);
        setMember(mRes.data);
        setProgress(progRes.data);
        setPayments(payRes.data.payments);
      } catch (err) {
        toast.error('Failed to load member');
      }
      setLoading(false);
    };
    load();
  }, [id]);

  const addProgress = async () => {
    const data = {};
    Object.entries(pForm).forEach(([k, v]) => {
      if (v !== '' && v !== null) data[k] = k === 'notes' ? v : parseFloat(v);
    });
    if (!data.weight) { toast.error('Weight is required'); return; }
    try {
      await api.post(`/members/${id}/progress`, data);
      toast.success('Progress recorded');
      setShowProgressForm(false);
      setPForm({ weight: '', height: '', body_fat_percentage: '', chest: '', waist: '', hips: '', shoulders: '', notes: '' });
      const res = await api.get(`/members/${id}/progress`);
      setProgress(res.data);
    } catch (err) {
      toast.error('Failed to add progress');
    }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>;
  if (!member) return <div className="text-center text-muted-foreground py-20">Member not found</div>;

  const chartData = [...progress].reverse().map(p => ({
    date: p.date,
    Weight: p.weight,
    BMI: p.bmi,
    'Body Fat': p.body_fat_percentage,
  }));

  const statusCls = member.membership_status === 'Active' ? 'bg-green-500/10 text-green-400 border-green-500/20' : 'bg-red-500/10 text-red-400 border-red-500/20';

  return (
    <div className="space-y-6 animate-fade-in" data-testid="member-detail-page">
      {/* Back */}
      <Link to="/members" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back to Members
      </Link>

      {/* Member Info */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="border-border" data-testid="member-info-card">
          <CardContent className="p-6">
            <div className="flex items-center gap-4 mb-5">
              <div className="w-14 h-14 rounded-full bg-primary/15 flex items-center justify-center text-primary font-heading text-xl font-bold">
                {member.full_name?.charAt(0)}
              </div>
              <div>
                <h2 className="font-heading text-xl font-bold tracking-tight">{member.full_name}</h2>
                <Badge variant="outline" className={`${statusCls} text-xs mt-1`}>{member.membership_status}</Badge>
              </div>
            </div>
            <div className="space-y-3 text-sm">
              <div className="flex items-center gap-2 text-muted-foreground"><Phone className="w-3.5 h-3.5" />{member.mobile_number}</div>
              {member.email && <div className="flex items-center gap-2 text-muted-foreground"><Mail className="w-3.5 h-3.5" />{member.email}</div>}
              <div className="flex items-center gap-2 text-muted-foreground"><User className="w-3.5 h-3.5" />{member.gender}</div>
              <div className="flex items-center gap-2 text-muted-foreground"><Calendar className="w-3.5 h-3.5" />Joined: {member.join_date}</div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardContent className="p-6">
            <h3 className="font-heading text-base font-semibold tracking-wide uppercase mb-4">Membership</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">Plan</span><span className="font-medium">{member.plan_name || 'None'}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Start</span><span>{member.membership_start_date || '-'}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">End</span><span>{member.membership_end_date || '-'}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Status</span><Badge variant="outline" className={`${statusCls} text-xs`}>{member.membership_status}</Badge></div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardContent className="p-6">
            <h3 className="font-heading text-base font-semibold tracking-wide uppercase mb-4">Latest Stats</h3>
            {progress.length > 0 ? (
              <div className="space-y-3 text-sm">
                <div className="flex justify-between"><span className="text-muted-foreground">Weight</span><span className="font-medium">{progress[0].weight} kg</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">BMI</span><span className="font-medium">{progress[0].bmi || '-'}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Body Fat</span><span>{progress[0].body_fat_percentage ? `${progress[0].body_fat_percentage}%` : '-'}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Last Updated</span><span>{progress[0].date}</span></div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No progress data yet</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="progress" className="space-y-4">
        <TabsList className="bg-secondary">
          <TabsTrigger value="progress" data-testid="tab-progress"><Dumbbell className="w-3.5 h-3.5 mr-1.5" />Progress</TabsTrigger>
          <TabsTrigger value="payments" data-testid="tab-payments"><CreditCard className="w-3.5 h-3.5 mr-1.5" />Payments</TabsTrigger>
        </TabsList>

        <TabsContent value="progress" className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-heading text-lg font-semibold tracking-tight uppercase">Body Progress</h3>
            <Button size="sm" onClick={() => setShowProgressForm(!showProgressForm)} data-testid="add-progress-btn">
              <Plus className="w-3.5 h-3.5 mr-1.5" /> Add Entry
            </Button>
          </div>

          {showProgressForm && (
            <Card className="border-border border-primary/30" data-testid="progress-form">
              <CardContent className="p-5 space-y-4">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {[
                    { key: 'weight', label: 'Weight (kg) *' },
                    { key: 'height', label: 'Height (cm)' },
                    { key: 'body_fat_percentage', label: 'Body Fat %' },
                    { key: 'chest', label: 'Chest (cm)' },
                    { key: 'waist', label: 'Waist (cm)' },
                    { key: 'hips', label: 'Hips (cm)' },
                    { key: 'shoulders', label: 'Shoulders (cm)' },
                  ].map(({ key, label }) => (
                    <div key={key} className="space-y-1">
                      <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</Label>
                      <Input
                        type="number"
                        step="0.1"
                        value={pForm[key]}
                        onChange={(e) => setPForm({ ...pForm, [key]: e.target.value })}
                        className="bg-secondary h-9"
                        data-testid={`progress-${key}`}
                      />
                    </div>
                  ))}
                  <div className="space-y-1">
                    <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">Notes</Label>
                    <Input value={pForm.notes} onChange={(e) => setPForm({ ...pForm, notes: e.target.value })} className="bg-secondary h-9" />
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="ghost" size="sm" onClick={() => setShowProgressForm(false)}>Cancel</Button>
                  <Button size="sm" onClick={addProgress} data-testid="save-progress-btn">Save Progress</Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Chart */}
          {chartData.length > 1 && (
            <Card className="border-border" data-testid="progress-chart">
              <CardContent className="p-5">
                <ResponsiveContainer width="100%" height={250}>
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(240 4% 16%)" />
                    <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#A1A1AA' }} />
                    <YAxis tick={{ fontSize: 10, fill: '#A1A1AA' }} />
                    <Tooltip content={<CustomTooltip />} />
                    <Line type="monotone" dataKey="Weight" stroke="#F97316" strokeWidth={2} dot={{ r: 3 }} name="Weight" />
                    <Line type="monotone" dataKey="BMI" stroke="#3B82F6" strokeWidth={2} dot={{ r: 3 }} name="BMI" />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}

          {/* Progress Table */}
          <Card className="border-border">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-xs">Date</TableHead>
                    <TableHead className="text-xs">Weight</TableHead>
                    <TableHead className="text-xs">BMI</TableHead>
                    <TableHead className="text-xs hidden md:table-cell">Body Fat</TableHead>
                    <TableHead className="text-xs hidden md:table-cell">Chest</TableHead>
                    <TableHead className="text-xs hidden md:table-cell">Waist</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {progress.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="text-sm">{p.date}</TableCell>
                      <TableCell className="text-sm font-medium">{p.weight} kg</TableCell>
                      <TableCell className="text-sm">{p.bmi || '-'}</TableCell>
                      <TableCell className="text-sm hidden md:table-cell">{p.body_fat_percentage ? `${p.body_fat_percentage}%` : '-'}</TableCell>
                      <TableCell className="text-sm hidden md:table-cell">{p.chest || '-'}</TableCell>
                      <TableCell className="text-sm hidden md:table-cell">{p.waist || '-'}</TableCell>
                    </TableRow>
                  ))}
                  {progress.length === 0 && (
                    <TableRow><TableCell colSpan={6} className="text-center text-sm text-muted-foreground py-8">No progress data</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="payments">
          <Card className="border-border">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-xs">Date</TableHead>
                    <TableHead className="text-xs">Amount</TableHead>
                    <TableHead className="text-xs">Method</TableHead>
                    <TableHead className="text-xs">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payments.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="text-sm">{p.date}</TableCell>
                      <TableCell className="text-sm font-medium">Rs.{p.amount?.toLocaleString()}</TableCell>
                      <TableCell className="text-sm">{p.method}</TableCell>
                      <TableCell><Badge variant="outline" className="bg-green-500/10 text-green-400 border-green-500/20 text-xs">{p.status}</Badge></TableCell>
                    </TableRow>
                  ))}
                  {payments.length === 0 && (
                    <TableRow><TableCell colSpan={4} className="text-center text-sm text-muted-foreground py-8">No payments</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
