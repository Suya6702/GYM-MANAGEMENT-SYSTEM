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
import { Bell, Send, MessageSquare } from 'lucide-react';
import { toast } from 'sonner';

const TEMPLATES = [
  'membership_expiry_reminder',
  'membership_expired',
  'membership_winback',
  'membership_renewed',
  'welcome_message',
  'birthday_greeting',
  'salary_slip',
  'payment_receipt',
  'custom_message',
];

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [members, setMembers] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showSend, setShowSend] = useState(false);
  const [form, setForm] = useState({ recipient_id: '', recipient_type: 'member', template: '', message: '' });

  const fetchData = async () => {
    try {
      const [notifRes, memRes] = await Promise.all([
        api.get('/notifications'),
        api.get('/members', { params: { limit: 200 } }),
      ]);
      setNotifications(notifRes.data.notifications);
      setTotal(notifRes.data.total);
      setMembers(memRes.data.members);
    } catch (err) {
      toast.error('Failed to load notifications');
    }
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const handleSend = async () => {
    if (!form.recipient_id || !form.template) { toast.error('Recipient and template are required'); return; }
    try {
      await api.post('/notifications/send', form);
      toast.success('Notification sent (mocked)');
      setShowSend(false);
      setForm({ recipient_id: '', recipient_type: 'member', template: '', message: '' });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to send');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in" data-testid="notifications-page">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight uppercase">Notifications</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {total} logs | <span className="text-yellow-400">WhatsApp integration is MOCKED</span>
          </p>
        </div>
        <Button onClick={() => setShowSend(true)} className="shadow-[0_0_10px_rgba(249,115,22,0.2)]" data-testid="send-notification-btn">
          <Send className="w-4 h-4 mr-2" /> Send Notification
        </Button>
      </div>

      {/* Info Banner */}
      <Card className="border-border border-yellow-500/30 bg-yellow-500/5">
        <CardContent className="p-4 flex items-center gap-3">
          <MessageSquare className="w-5 h-5 text-yellow-400 shrink-0" />
          <div>
            <p className="text-sm font-medium text-yellow-400">WhatsApp Integration — Mocked Mode</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              All notification sends are simulated. Connect Meta WhatsApp Business API credentials to enable real delivery.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Notification Log Table */}
      <Card className="border-border" data-testid="notifications-table-card">
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center h-40"><div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">Sent At</TableHead>
                  <TableHead className="text-xs">Recipient</TableHead>
                  <TableHead className="text-xs">Template</TableHead>
                  <TableHead className="text-xs hidden md:table-cell">Message</TableHead>
                  <TableHead className="text-xs">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {notifications.map((n) => (
                  <TableRow key={n.id}>
                    <TableCell className="text-sm">{new Date(n.sent_at).toLocaleString()}</TableCell>
                    <TableCell className="text-sm font-medium">{n.recipient_name}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-[10px] bg-blue-500/10 text-blue-400 border-blue-500/20">
                        {n.template}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground hidden md:table-cell max-w-xs truncate">{n.message}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-[10px] bg-yellow-500/10 text-yellow-400 border-yellow-500/20">
                        {n.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
                {notifications.length === 0 && (
                  <TableRow><TableCell colSpan={5} className="text-center py-8 text-sm text-muted-foreground">No notifications sent yet</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Send Dialog */}
      <Dialog open={showSend} onOpenChange={setShowSend}>
        <DialogContent className="bg-card border-border" data-testid="send-notification-dialog">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl font-bold tracking-tight uppercase">Send Notification</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label className="text-xs uppercase tracking-wide text-muted-foreground">Recipient (Member) *</Label>
              <Select value={form.recipient_id} onValueChange={(v) => setForm({ ...form, recipient_id: v })}>
                <SelectTrigger className="bg-secondary" data-testid="notif-recipient"><SelectValue placeholder="Select member" /></SelectTrigger>
                <SelectContent>
                  {members.map(m => <SelectItem key={m.id} value={m.id}>{m.full_name} — {m.mobile_number}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-xs uppercase tracking-wide text-muted-foreground">Template *</Label>
              <Select value={form.template} onValueChange={(v) => setForm({ ...form, template: v })}>
                <SelectTrigger className="bg-secondary" data-testid="notif-template"><SelectValue placeholder="Select template" /></SelectTrigger>
                <SelectContent>
                  {TEMPLATES.map(t => <SelectItem key={t} value={t}>{t.replace(/_/g, ' ')}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-xs uppercase tracking-wide text-muted-foreground">Custom Message</Label>
              <Input value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="Optional custom message" className="bg-secondary" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setShowSend(false)}>Cancel</Button>
            <Button onClick={handleSend} data-testid="confirm-send-notif-btn">Send (Mocked)</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
