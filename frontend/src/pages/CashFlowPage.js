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
import { ArrowUpRight, ArrowDownRight, Plus, Wallet, Building2, Smartphone } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { toast } from 'sonner';

const TYPES_IN = ['Member Payment (Cash)', 'Member Payment (Online)', 'Supplement / Retail Sale', 'Other Income', 'Loan / Investment'];
const TYPES_OUT = ['Transfer to Bank', 'Owner Withdrawal', 'Staff Salary Payment', 'Staff Advance Payment', 'Vendor Payment', 'Petty Cash Expense', 'Loan Repayment'];
const ACCOUNTS = ['Cash Safe', 'Bank Account', 'UPI/Digital'];

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-zinc-900/95 border border-zinc-800 rounded-md px-3 py-2 text-xs shadow-xl">
      <p className="text-muted-foreground mb-1">{label}</p>
      {payload.map((p) => (
        <p key={p.dataKey || p.name} style={{ color: p.fill || p.color }} className="font-medium">{p.name}: Rs.{p.value?.toLocaleString()}</p>
      ))}
    </div>
  );
};

export default function CashFlowPage() {
  const [transactions, setTransactions] = useState([]);
  const [balances, setBalances] = useState({});
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [dirFilter, setDirFilter] = useState('');
  const [form, setForm] = useState({ type: '', direction: 'IN', amount: '', account: 'Cash Safe', description: '' });

  const fetchData = async () => {
    try {
      const params = {};
      if (dirFilter && dirFilter !== 'all') params.direction = dirFilter;
      const [txRes, balRes] = await Promise.all([
        api.get('/cash-flow', { params }),
        api.get('/cash-flow/balances'),
      ]);
      setTransactions(txRes.data.transactions);
      setTotal(txRes.data.total);
      setBalances(balRes.data);
    } catch (err) {
      toast.error('Failed to load cash flow');
    }
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, [dirFilter]);

  const handleAdd = async () => {
    if (!form.type || !form.amount) { toast.error('Type and amount required'); return; }
    try {
      await api.post('/cash-flow', { ...form, amount: parseFloat(form.amount) });
      toast.success('Transaction recorded');
      setShowAdd(false);
      setForm({ type: '', direction: 'IN', amount: '', account: 'Cash Safe', description: '' });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to record');
    }
  };

  const accountIcons = { 'Cash Safe': Wallet, 'Bank Account': Building2, 'UPI/Digital': Smartphone };

  // Build chart data: last 7 days IN vs OUT
  const last7 = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const ds = d.toISOString().split('T')[0];
    const dayIn = transactions.filter(t => t.date === ds && t.direction === 'IN').reduce((s, t) => s + t.amount, 0);
    const dayOut = transactions.filter(t => t.date === ds && t.direction === 'OUT').reduce((s, t) => s + t.amount, 0);
    last7.push({ date: d.toLocaleDateString('en', { day: 'numeric', month: 'short' }), 'Money In': dayIn, 'Money Out': dayOut });
  }

  return (
    <div className="space-y-6 animate-fade-in" data-testid="cashflow-page">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight uppercase">Cash Flow</h1>
          <p className="text-sm text-muted-foreground mt-1">{total} transactions</p>
        </div>
        <Button onClick={() => setShowAdd(true)} className="shadow-[0_0_10px_rgba(249,115,22,0.2)]" data-testid="add-cashflow-btn">
          <Plus className="w-4 h-4 mr-2" /> Record Transaction
        </Button>
      </div>

      {/* Account Balances */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4" data-testid="account-balances">
        {ACCOUNTS.map((acc) => {
          const bal = balances[acc] || { balance: 0, total_in: 0, total_out: 0 };
          const Icon = accountIcons[acc] || Wallet;
          return (
            <Card key={acc} className="kpi-card border-border hover:border-primary/40 transition-colors">              <CardContent className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <span className="text-xs font-medium tracking-wide uppercase text-muted-foreground">{acc}</span>
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <p className={`font-heading text-2xl font-bold tracking-tight ${bal.balance >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                  Rs.{bal.balance.toLocaleString()}
                </p>
                <div className="flex gap-4 mt-2 text-xs">
                  <span className="text-green-400 flex items-center gap-1"><ArrowUpRight className="w-3 h-3" />Rs.{bal.total_in.toLocaleString()}</span>
                  <span className="text-red-400 flex items-center gap-1"><ArrowDownRight className="w-3 h-3" />Rs.{bal.total_out.toLocaleString()}</span>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Chart */}
      <Card className="border-border" data-testid="cashflow-chart-card">
        <CardHeader className="pb-2">
          <CardTitle className="font-heading text-base font-semibold tracking-wide uppercase">Last 7 Days</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={last7}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(240 4% 16%)" />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#A1A1AA' }} />
              <YAxis tick={{ fontSize: 11, fill: '#A1A1AA' }} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="Money In" fill="#22C55E" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Money Out" fill="#EF4444" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Filter + Table */}
      <div className="flex gap-3">
        <Select value={dirFilter} onValueChange={setDirFilter}>
          <SelectTrigger className="w-[160px] bg-secondary" data-testid="cashflow-dir-filter">
            <SelectValue placeholder="All Flows" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Flows</SelectItem>
            <SelectItem value="IN">Money In</SelectItem>
            <SelectItem value="OUT">Money Out</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card className="border-border" data-testid="cashflow-table-card">
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center h-40"><div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">Date</TableHead>
                  <TableHead className="text-xs">Type</TableHead>
                  <TableHead className="text-xs hidden md:table-cell">Account</TableHead>
                  <TableHead className="text-xs">Amount</TableHead>
                  <TableHead className="text-xs hidden md:table-cell">Description</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactions.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell className="text-sm">{t.date}</TableCell>
                    <TableCell className="text-sm">{t.type}</TableCell>
                    <TableCell className="text-sm hidden md:table-cell">{t.account}</TableCell>
                    <TableCell>
                      <span className={`text-sm font-medium flex items-center gap-1 ${t.direction === 'IN' ? 'text-green-400' : 'text-red-400'}`}>
                        {t.direction === 'IN' ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                        Rs.{t.amount?.toLocaleString()}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground hidden md:table-cell">{t.description || '-'}</TableCell>
                  </TableRow>
                ))}
                {transactions.length === 0 && <TableRow><TableCell colSpan={5} className="text-center py-8 text-sm text-muted-foreground">No transactions found</TableCell></TableRow>}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Add Dialog */}
      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent className="bg-card border-border" data-testid="add-cashflow-dialog">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl font-bold tracking-tight uppercase">Record Transaction</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs uppercase tracking-wide text-muted-foreground">Direction *</Label>
                <Select value={form.direction} onValueChange={(v) => setForm({ ...form, direction: v, type: '' })}>
                  <SelectTrigger className="bg-secondary"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="IN">Money In</SelectItem>
                    <SelectItem value="OUT">Money Out</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="text-xs uppercase tracking-wide text-muted-foreground">Type *</Label>
                <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
                  <SelectTrigger className="bg-secondary" data-testid="cashflow-type"><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>
                    {(form.direction === 'IN' ? TYPES_IN : TYPES_OUT).map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs uppercase tracking-wide text-muted-foreground">Amount (Rs.) *</Label>
                <Input type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="bg-secondary" data-testid="cashflow-amount" />
              </div>
              <div className="space-y-2">
                <Label className="text-xs uppercase tracking-wide text-muted-foreground">Account</Label>
                <Select value={form.account} onValueChange={(v) => setForm({ ...form, account: v })}>
                  <SelectTrigger className="bg-secondary"><SelectValue /></SelectTrigger>
                  <SelectContent>{ACCOUNTS.map(a => <SelectItem key={a} value={a}>{a}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-xs uppercase tracking-wide text-muted-foreground">Description</Label>
              <Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="bg-secondary" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setShowAdd(false)}>Cancel</Button>
            <Button onClick={handleAdd} data-testid="confirm-add-cashflow-btn">Record</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
