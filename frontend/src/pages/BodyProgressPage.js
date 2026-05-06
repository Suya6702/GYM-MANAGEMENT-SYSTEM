import React, { useState, useEffect } from 'react';
import api from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Search, Dumbbell, TrendingDown, TrendingUp, Scale } from 'lucide-react';
import { toast } from 'sonner';

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-zinc-900/95 border border-zinc-800 rounded-md px-3 py-2 text-xs shadow-xl">
      <p className="text-muted-foreground mb-1">{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }} className="font-medium">{p.name}: {p.value}</p>
      ))}
    </div>
  );
};

export default function BodyProgressPage() {
  const [members, setMembers] = useState([]);
  const [selectedMember, setSelectedMember] = useState(null);
  const [progress, setProgress] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ weight: '', height: '', body_fat_percentage: '', chest: '', waist: '', hips: '', left_bicep: '', right_bicep: '', left_thigh: '', right_thigh: '', shoulders: '', notes: '' });

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await api.get('/members', { params: { search, limit: 100 } });
        setMembers(res.data.members);
      } catch (err) { console.error('Failed to load members:', err); }
      setLoading(false);
    };
    const t = setTimeout(fetch, 300);
    return () => clearTimeout(t);
  }, [search]);

  const selectMember = async (member) => {
    setSelectedMember(member);
    try {
      const res = await api.get(`/members/${member.id}/progress`);
      setProgress(res.data);
    } catch {
      toast.error('Failed to load progress');
    }
  };

  const addEntry = async () => {
    if (!form.weight || !selectedMember) { toast.error('Select member and enter weight'); return; }
    const data = {};
    Object.entries(form).forEach(([k, v]) => {
      if (v !== '' && v !== null) data[k] = k === 'notes' ? v : parseFloat(v);
    });
    try {
      await api.post(`/members/${selectedMember.id}/progress`, data);
      toast.success('Progress saved');
      setShowForm(false);
      setForm({ weight: '', height: '', body_fat_percentage: '', chest: '', waist: '', hips: '', left_bicep: '', right_bicep: '', left_thigh: '', right_thigh: '', shoulders: '', notes: '' });
      const res = await api.get(`/members/${selectedMember.id}/progress`);
      setProgress(res.data);
    } catch (err) {
      toast.error('Failed to save');
    }
  };

  const chartData = [...progress].reverse().map(p => ({
    date: p.date,
    Weight: p.weight,
    BMI: p.bmi,
    'Fat %': p.body_fat_percentage,
  }));

  const getBmiClass = (bmi) => {
    if (!bmi) return '';
    if (bmi < 18.5) return 'text-blue-400';
    if (bmi < 25) return 'text-green-400';
    if (bmi < 30) return 'text-yellow-400';
    return 'text-red-400';
  };

  const getBmiLabel = (bmi) => {
    if (!bmi) return '-';
    if (bmi < 18.5) return 'Underweight';
    if (bmi < 25) return 'Normal';
    if (bmi < 30) return 'Overweight';
    return 'Obese';
  };

  return (
    <div className="space-y-6 animate-fade-in" data-testid="body-progress-page">
      <h1 className="font-heading text-2xl font-bold tracking-tight uppercase">Body Progress Tracking</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Member list */}
        <Card className="border-border lg:col-span-1" data-testid="member-list-panel">
          <CardHeader className="pb-3">
            <CardTitle className="font-heading text-sm font-semibold tracking-wide uppercase">Select Member</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
              <Input placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9 bg-secondary h-9 text-sm" data-testid="progress-member-search" />
            </div>
            <div className="space-y-1 max-h-[400px] overflow-y-auto">
              {members.map(m => (
                <button
                  key={m.id}
                  onClick={() => selectMember(m)}
                  className={`w-full text-left px-3 py-2.5 rounded-md text-sm transition-colors ${selectedMember?.id === m.id ? 'bg-primary/10 text-primary border border-primary/20' : 'hover:bg-secondary text-muted-foreground'}`}
                  data-testid={`select-member-${m.id}`}
                >
                  <p className="font-medium text-foreground">{m.full_name}</p>
                  <p className="text-xs">{m.mobile_number}</p>
                </button>
              ))}
              {members.length === 0 && !loading && <p className="text-xs text-muted-foreground text-center py-4">No members</p>}
            </div>
          </CardContent>
        </Card>

        {/* Progress section */}
        <div className="lg:col-span-2 space-y-6">
          {!selectedMember ? (
            <Card className="border-border">
              <CardContent className="p-10 text-center text-muted-foreground">
                <Dumbbell className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p className="text-sm">Select a member to view progress</p>
              </CardContent>
            </Card>
          ) : (
            <>
              {/* Member header + quick stats */}
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-heading text-lg font-bold tracking-tight">{selectedMember.full_name}</h2>
                  <p className="text-xs text-muted-foreground">{progress.length} measurements recorded</p>
                </div>
                <Button size="sm" onClick={() => setShowForm(!showForm)} data-testid="toggle-progress-form">
                  {showForm ? 'Cancel' : 'Add Measurement'}
                </Button>
              </div>

              {/* Quick stats */}
              {progress.length > 0 && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <Card className="border-border">
                    <CardContent className="p-4 text-center">
                      <Scale className="w-4 h-4 mx-auto mb-1 text-primary" />
                      <p className="font-heading text-lg font-bold">{progress[0].weight} kg</p>
                      <p className="text-[10px] text-muted-foreground uppercase">Current Weight</p>
                    </CardContent>
                  </Card>
                  <Card className="border-border">
                    <CardContent className="p-4 text-center">
                      <p className={`font-heading text-lg font-bold ${getBmiClass(progress[0].bmi)}`}>{progress[0].bmi || '-'}</p>
                      <p className="text-[10px] text-muted-foreground uppercase">BMI ({getBmiLabel(progress[0].bmi)})</p>
                    </CardContent>
                  </Card>
                  <Card className="border-border">
                    <CardContent className="p-4 text-center">
                      <p className="font-heading text-lg font-bold">{progress[0].body_fat_percentage ? `${progress[0].body_fat_percentage}%` : '-'}</p>
                      <p className="text-[10px] text-muted-foreground uppercase">Body Fat</p>
                    </CardContent>
                  </Card>
                  <Card className="border-border">
                    <CardContent className="p-4 text-center">
                      {progress.length >= 2 ? (
                        <>
                          <div className="flex items-center justify-center gap-1">
                            {progress[0].weight < progress[1].weight ? <TrendingDown className="w-4 h-4 text-green-400" /> : <TrendingUp className="w-4 h-4 text-red-400" />}
                            <p className="font-heading text-lg font-bold">{Math.abs(progress[0].weight - progress[1].weight).toFixed(1)} kg</p>
                          </div>
                          <p className="text-[10px] text-muted-foreground uppercase">Last Change</p>
                        </>
                      ) : <p className="text-xs text-muted-foreground">Need 2+ entries</p>}
                    </CardContent>
                  </Card>
                </div>
              )}

              {/* Add form */}
              {showForm && (
                <Card className="border-border border-primary/30" data-testid="progress-entry-form">
                  <CardContent className="p-5 space-y-4">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      {[
                        { key: 'weight', label: 'Weight (kg) *' }, { key: 'height', label: 'Height (cm)' },
                        { key: 'body_fat_percentage', label: 'Body Fat %' }, { key: 'chest', label: 'Chest (cm)' },
                        { key: 'waist', label: 'Waist (cm)' }, { key: 'hips', label: 'Hips (cm)' },
                        { key: 'left_bicep', label: 'L. Bicep (cm)' }, { key: 'right_bicep', label: 'R. Bicep (cm)' },
                        { key: 'left_thigh', label: 'L. Thigh (cm)' }, { key: 'right_thigh', label: 'R. Thigh (cm)' },
                        { key: 'shoulders', label: 'Shoulders (cm)' },
                      ].map(({ key, label }) => (
                        <div key={key} className="space-y-1">
                          <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</Label>
                          <Input type="number" step="0.1" value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} className="bg-secondary h-9" />
                        </div>
                      ))}
                      <div className="space-y-1">
                        <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">Notes</Label>
                        <Input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="bg-secondary h-9" />
                      </div>
                    </div>
                    <Button onClick={addEntry} data-testid="save-body-progress-btn">Save Entry</Button>
                  </CardContent>
                </Card>
              )}

              {/* Chart */}
              {chartData.length > 1 && (
                <Card className="border-border">
                  <CardHeader className="pb-2">
                    <CardTitle className="font-heading text-sm font-semibold tracking-wide uppercase">Progress Over Time</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={220}>
                      <LineChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(240 4% 16%)" />
                        <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#A1A1AA' }} />
                        <YAxis tick={{ fontSize: 10, fill: '#A1A1AA' }} />
                        <Tooltip content={<CustomTooltip />} />
                        <Line type="monotone" dataKey="Weight" stroke="#F97316" strokeWidth={2} dot={{ r: 3 }} />
                        <Line type="monotone" dataKey="BMI" stroke="#3B82F6" strokeWidth={2} dot={{ r: 3 }} />
                        <Line type="monotone" dataKey="Fat %" stroke="#22C55E" strokeWidth={2} dot={{ r: 3 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              )}

              {/* History table */}
              <Card className="border-border">
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-xs">Date</TableHead>
                        <TableHead className="text-xs">Weight</TableHead>
                        <TableHead className="text-xs">BMI</TableHead>
                        <TableHead className="text-xs hidden md:table-cell">Fat %</TableHead>
                        <TableHead className="text-xs hidden md:table-cell">Chest</TableHead>
                        <TableHead className="text-xs hidden md:table-cell">Waist</TableHead>
                        <TableHead className="text-xs hidden md:table-cell">Shoulders</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {progress.map(p => (
                        <TableRow key={p.id}>
                          <TableCell className="text-sm">{p.date}</TableCell>
                          <TableCell className="text-sm font-medium">{p.weight} kg</TableCell>
                          <TableCell className={`text-sm ${getBmiClass(p.bmi)}`}>{p.bmi || '-'}</TableCell>
                          <TableCell className="text-sm hidden md:table-cell">{p.body_fat_percentage || '-'}</TableCell>
                          <TableCell className="text-sm hidden md:table-cell">{p.chest || '-'}</TableCell>
                          <TableCell className="text-sm hidden md:table-cell">{p.waist || '-'}</TableCell>
                          <TableCell className="text-sm hidden md:table-cell">{p.shoulders || '-'}</TableCell>
                        </TableRow>
                      ))}
                      {progress.length === 0 && <TableRow><TableCell colSpan={7} className="text-center py-8 text-sm text-muted-foreground">No entries yet</TableCell></TableRow>}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
