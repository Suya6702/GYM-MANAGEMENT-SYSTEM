import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  Users, UserCheck, TrendingUp, AlertTriangle, DollarSign, ArrowDownUp,
  UserCog, UserPlus, Clock, Send, CreditCard, ArrowUpRight, ArrowDownRight
} from 'lucide-react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, BarChart, Bar
} from 'recharts';
import { toast } from 'sonner';

const CHART_COLORS = ['#F97316', '#3B82F6', '#22C55E', '#EAB308', '#EF4444', '#8B5CF6'];

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-zinc-900/95 border border-zinc-800 rounded-md px-3 py-2 text-xs shadow-xl">
      <p className="text-muted-foreground mb-1">{label}</p>
      {payload.map((p) => (
        <p key={p.dataKey || p.name} style={{ color: p.color }} className="font-medium">
          {p.name}: {typeof p.value === 'number' ? `Rs.${p.value.toLocaleString()}` : p.value}
        </p>
      ))}
    </div>
  );
};

export default function DashboardPage({ gymSettings }) {
  const [kpis, setKpis] = useState(null);
  const [charts, setCharts] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      const [kpiRes, chartRes] = await Promise.all([
        api.get('/dashboard/kpis'),
        api.get('/dashboard/charts'),
      ]);
      setKpis(kpiRes.data);
      setCharts(chartRes.data);
    } catch (err) {
      toast.error('Failed to load dashboard data');
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 60000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const kpiCards = [
    { label: 'Total Members', value: kpis?.total_members || 0, icon: Users, color: 'text-blue-400' },
    { label: 'Active Members', value: kpis?.active_members || 0, icon: UserCheck, color: 'text-green-400' },
    { label: 'Revenue (Month)', value: `Rs.${(kpis?.revenue_this_month || 0).toLocaleString()}`, icon: TrendingUp, color: 'text-primary' },
    { label: 'Expiring Soon', value: kpis?.expiring_soon || 0, icon: AlertTriangle, color: 'text-yellow-400' },
    { label: 'Expenses (Month)', value: `Rs.${(kpis?.expenses_this_month || 0).toLocaleString()}`, icon: DollarSign, color: 'text-red-400' },
    { label: 'Net Cash Flow', value: `Rs.${(kpis?.net_cash_flow || 0).toLocaleString()}`, icon: ArrowDownUp, color: kpis?.net_cash_flow >= 0 ? 'text-green-400' : 'text-red-400' },
    { label: 'Staff Count', value: kpis?.staff_count || 0, icon: UserCog, color: 'text-purple-400' },
    { label: 'New This Month', value: kpis?.new_members_month || 0, icon: UserPlus, color: 'text-cyan-400' },
  ];

  const getDaysClass = (endDate) => {
    if (!endDate) return 'text-muted-foreground';
    const diff = Math.ceil((new Date(endDate) - new Date()) / (1000 * 60 * 60 * 24));
    if (diff < 0) return 'text-red-400';
    if (diff <= 3) return 'text-yellow-400';
    return 'text-green-400';
  };

  const getDaysText = (endDate) => {
    if (!endDate) return '-';
    const diff = Math.ceil((new Date(endDate) - new Date()) / (1000 * 60 * 60 * 24));
    if (diff < 0) return `${Math.abs(diff)}d overdue`;
    if (diff === 0) return 'Today';
    return `${diff}d left`;
  };

  const backendUrl = process.env.REACT_APP_BACKEND_URL || '';
  const resolveUrl = (u) => (u && u.startsWith('/') ? `${backendUrl}${u}` : u);
  const dashboardBg = gymSettings?.theme?.dashboard_bg_url;
  const overlayOpacity = gymSettings?.theme?.overlay_opacity ?? 0.6;
  const overlayBlur = gymSettings?.theme?.overlay_blur ?? 8;
  const bgColor = gymSettings?.theme?.background_color;

  return (
    <div
      className="space-y-6 animate-fade-in relative"
      data-testid="dashboard-page"
      style={dashboardBg ? {
        backgroundImage: `linear-gradient(${bgColor || 'rgba(9,9,11,1)'}${overlayOpacity ? '' : ''}, transparent), url("${resolveUrl(dashboardBg)}")`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundAttachment: 'fixed',
      } : undefined}
    >
      {dashboardBg && (
        <div
          className="fixed inset-0 -z-10 pointer-events-none"
          style={{
            backgroundImage: `url("${resolveUrl(dashboardBg)}")`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
          data-testid="dashboard-bg-image"
        >
          <div className="absolute inset-0" style={{ backgroundColor: bgColor || '#09090B', opacity: overlayOpacity, backdropFilter: `blur(${overlayBlur}px)` }} />
        </div>
      )}
      {/* Dynamic Gym Banner */}
      {gymSettings?.banner_image_url && (
        <div className="relative h-36 rounded-lg overflow-hidden border border-border" data-testid="gym-banner">
          <img src={resolveUrl(gymSettings.banner_image_url)} alt={gymSettings.gym_name || 'Gym'} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-background via-background/70 to-transparent flex items-center px-8">
            <div className="flex items-center gap-4">
              {gymSettings.logo_url && <img src={resolveUrl(gymSettings.logo_url)} alt="Logo" className="w-14 h-14 rounded-md object-cover border border-border" />}
              <div>
                <h1 className="font-heading text-2xl font-bold tracking-tight uppercase text-foreground">{gymSettings.gym_name || 'GymPro'}</h1>
                <p className="text-sm text-muted-foreground">Management Dashboard</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 stagger-children" data-testid="kpi-grid">
        {kpiCards.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.label} className="kpi-card border-border hover:border-primary/40 transition-colors duration-300">
              <CardContent className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <span className="text-xs font-medium tracking-wide uppercase text-muted-foreground">{kpi.label}</span>
                  <Icon className={`w-4 h-4 ${kpi.color}`} />
                </div>
                <p className="font-heading text-2xl font-bold tracking-tight" data-testid={`kpi-${kpi.label.toLowerCase().replace(/\s+/g, '-')}`}>
                  {kpi.value}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Revenue Trend */}
        <Card className="lg:col-span-2 border-border" data-testid="revenue-chart-card">
          <CardHeader className="pb-2">
            <CardTitle className="font-heading text-base font-semibold tracking-wide uppercase">Revenue Trend</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={charts?.revenue_trend || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(240 4% 16%)" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#A1A1AA' }} />
                <YAxis tick={{ fontSize: 11, fill: '#A1A1AA' }} />
                <Tooltip content={<CustomTooltip />} />
                <Line type="monotone" dataKey="revenue" stroke="#F97316" strokeWidth={2.5} dot={{ fill: '#F97316', r: 4 }} activeDot={{ r: 6 }} name="Revenue" />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Expense Breakdown */}
        <Card className="border-border" data-testid="expense-chart-card">
          <CardHeader className="pb-2">
            <CardTitle className="font-heading text-base font-semibold tracking-wide uppercase">Expenses by Category</CardTitle>
          </CardHeader>
          <CardContent>
            {charts?.expense_breakdown?.length > 0 ? (
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie
                    data={charts.expense_breakdown}
                    dataKey="amount"
                    nameKey="category"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={3}
                  >
                    {charts.expense_breakdown.map((entry, i) => (
                      <Cell key={entry.category} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[260px] flex items-center justify-center text-sm text-muted-foreground">No expense data</div>
            )}
            <div className="flex flex-wrap gap-2 mt-2">
              {charts?.expense_breakdown?.slice(0, 4).map((cat) => (
                <span key={cat.category} className="text-[10px] flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full" style={{ background: CHART_COLORS[charts.expense_breakdown.indexOf(cat)] }} />
                  {cat.category}
                </span>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Plan Distribution + Expiring Members */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Plan Distribution */}
        <Card className="border-border" data-testid="plan-distribution-card">
          <CardHeader className="pb-2">
            <CardTitle className="font-heading text-base font-semibold tracking-wide uppercase">Plan Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            {charts?.plan_distribution?.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={charts.plan_distribution} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(240 4% 16%)" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 11, fill: '#A1A1AA' }} />
                  <YAxis dataKey="plan" type="category" tick={{ fontSize: 11, fill: '#A1A1AA' }} width={80} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="count" fill="#3B82F6" radius={[0, 4, 4, 0]} name="Members" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[220px] flex items-center justify-center text-sm text-muted-foreground">No plan data</div>
            )}
          </CardContent>
        </Card>

        {/* Expiring Members Table */}
        <Card className="lg:col-span-2 border-border" data-testid="expiring-members-card">
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="font-heading text-base font-semibold tracking-wide uppercase">Expiring / Expired Members</CardTitle>
            <Link to="/members">
              <Button variant="ghost" size="sm" className="text-xs text-primary">View All</Button>
            </Link>
          </CardHeader>
          <CardContent>
            {charts?.expiring_members?.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-xs">Member</TableHead>
                    <TableHead className="text-xs">Plan</TableHead>
                    <TableHead className="text-xs">Expiry</TableHead>
                    <TableHead className="text-xs">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {charts.expiring_members.slice(0, 8).map((m) => (
                    <TableRow key={m.id}>
                      <TableCell>
                        <Link to={`/members/${m.id}`} className="font-medium text-sm hover:text-primary transition-colors">
                          {m.full_name}
                        </Link>
                        <p className="text-xs text-muted-foreground">{m.mobile_number}</p>
                      </TableCell>
                      <TableCell className="text-sm">{m.plan_name || '-'}</TableCell>
                      <TableCell className={`text-sm font-medium ${getDaysClass(m.membership_end_date)}`}>
                        {getDaysText(m.membership_end_date)}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={
                            m.membership_status === 'Active'
                              ? 'bg-green-500/10 text-green-400 border-green-500/20 text-xs'
                              : 'bg-red-500/10 text-red-400 border-red-500/20 text-xs'
                          }
                        >
                          {m.membership_status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <div className="h-32 flex items-center justify-center text-sm text-muted-foreground">No expiring members</div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
