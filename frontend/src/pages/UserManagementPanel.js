import React, { useState, useEffect, useMemo } from 'react';
import api from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  UserPlus, Search, Edit, Trash2, Copy, KeyRound, Power, ShieldCheck,
  Sparkles, ClipboardList, RefreshCw, Eye, EyeOff,
} from 'lucide-react';
import { toast } from 'sonner';

const ROLE_LABELS = { owner: 'Owner', manager: 'Manager', trainer: 'Trainer', front_desk: 'Front Desk' };

function formatDate(iso) {
  if (!iso) return '—';
  try { return new Date(iso).toLocaleString(); } catch { return iso; }
}

function CredentialDisplay({ loginId, password, onClose }) {
  const [show, setShow] = useState(true);
  const text = `Login ID: ${loginId}\nPassword: ${password}\nLogin URL: ${window.location.origin}/login`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Credentials copied to clipboard');
    } catch {
      toast.error('Copy failed');
    }
  };
  return (
    <div className="space-y-3 p-4 rounded-md bg-primary/5 border border-primary/30" data-testid="credentials-display">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-primary">New credentials (shown once)</p>
        <button type="button" onClick={() => setShow(!show)} className="text-muted-foreground hover:text-foreground" data-testid="credentials-toggle-visibility">
          {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
      <div className="space-y-1 text-sm font-mono">
        <div><span className="text-muted-foreground">Login ID:</span> <span data-testid="cred-login-id">{loginId}</span></div>
        <div><span className="text-muted-foreground">Password:</span> <span data-testid="cred-password">{show ? password : '•'.repeat(password.length)}</span></div>
      </div>
      <div className="flex gap-2">
        <Button size="sm" onClick={copy} data-testid="copy-credentials-btn"><Copy className="w-3.5 h-3.5 mr-1.5" />Copy Credentials</Button>
        {onClose && <Button size="sm" variant="ghost" onClick={onClose} data-testid="credentials-close-btn">Close</Button>}
      </div>
    </div>
  );
}

export default function UserManagementPanel() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [permsCatalog, setPermsCatalog] = useState([]);
  const [roleDefaults, setRoleDefaults] = useState({});
  const [logs, setLogs] = useState([]);

  // Dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [form, setForm] = useState(null);
  const [credsToShow, setCredsToShow] = useState(null); // { login_id, password }
  const [resetOpen, setResetOpen] = useState(null); // user object
  const [confirmDelete, setConfirmDelete] = useState(null);

  const fetchUsers = async () => {
    try {
      const params = new URLSearchParams();
      if (search) params.set('q', search);
      if (roleFilter) params.set('role', roleFilter);
      if (statusFilter) params.set('status', statusFilter);
      const res = await api.get(`/users?${params.toString()}`);
      setUsers(res.data);
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to load users');
    }
    setLoading(false);
  };

  const fetchCatalog = async () => {
    try {
      const res = await api.get('/users/permissions');
      setPermsCatalog(res.data.permissions || []);
      setRoleDefaults(res.data.role_defaults || {});
    } catch {}
  };

  const fetchLogs = async () => {
    try {
      const res = await api.get('/users/login-logs?limit=50');
      setLogs(res.data);
    } catch {}
  };

  useEffect(() => { fetchCatalog(); fetchLogs(); /* eslint-disable-next-line */ }, []);
  useEffect(() => { fetchUsers(); /* eslint-disable-next-line */ }, [search, roleFilter, statusFilter]);

  const grouped = useMemo(() => {
    const map = {};
    permsCatalog.forEach((p) => { (map[p.group] = map[p.group] || []).push(p); });
    return map;
  }, [permsCatalog]);

  const openCreate = () => {
    setEditingUser(null);
    setForm({
      full_name: '', mobile: '', email: '', login_id: '', password: '', confirm_password: '',
      role: 'front_desk', permissions: roleDefaults['front_desk'] || [], status: 'Active',
    });
    setDialogOpen(true);
  };

  const openEdit = (u) => {
    setEditingUser(u);
    setForm({
      full_name: u.full_name || '', mobile: u.mobile || '', email: u.email || '',
      login_id: u.login_id, password: '', confirm_password: '',
      role: u.role, permissions: u.permissions || [], status: u.status || 'Active',
    });
    setDialogOpen(true);
  };

  const onRoleChange = (role) => {
    setForm((f) => ({ ...f, role, permissions: roleDefaults[role] || [] }));
  };

  const togglePerm = (key) => {
    setForm((f) => {
      const has = f.permissions.includes(key);
      return { ...f, permissions: has ? f.permissions.filter((p) => p !== key) : [...f.permissions, key] };
    });
  };

  const generatePassword = async () => {
    try {
      const res = await api.post(`/users/generate-password?hint=${encodeURIComponent(form.full_name || form.role)}`);
      setForm((f) => ({ ...f, password: res.data.password, confirm_password: res.data.password }));
      toast.success('Password generated');
    } catch {
      toast.error('Failed to generate password');
    }
  };

  const submit = async () => {
    if (!form.full_name || !form.login_id) {
      toast.error('Full name and Login ID are required');
      return;
    }
    if (!editingUser) {
      if (!form.password) {
        toast.error('Password required (or click Generate)');
        return;
      }
      if (form.password !== form.confirm_password) {
        toast.error('Passwords do not match');
        return;
      }
    }
    try {
      if (editingUser) {
        await api.put(`/users/${editingUser.id}`, {
          full_name: form.full_name,
          mobile: form.mobile,
          email: form.email,
          role: form.role,
          permissions: form.permissions,
          status: form.status,
        });
        toast.success('User updated');
        setDialogOpen(false);
        fetchUsers();
      } else {
        const res = await api.post('/users', {
          full_name: form.full_name,
          mobile: form.mobile,
          email: form.email,
          login_id: form.login_id,
          password: form.password,
          role: form.role,
          permissions: form.permissions,
          status: form.status,
        });
        toast.success('User created');
        setDialogOpen(false);
        if (res.data?.generated_password || form.password) {
          setCredsToShow({ login_id: res.data.user.login_id, password: res.data.generated_password || form.password });
        }
        fetchUsers();
      }
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Save failed');
    }
  };

  const doToggleStatus = async (u) => {
    const next = u.status === 'Active' ? 'Inactive' : 'Active';
    try {
      await api.patch(`/users/${u.id}/status`, { status: next });
      toast.success(`User ${next}`);
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed');
    }
  };

  const doDelete = async () => {
    if (!confirmDelete) return;
    try {
      await api.delete(`/users/${confirmDelete.id}`);
      toast.success('User deleted');
      setConfirmDelete(null);
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed');
    }
  };

  const doResetPassword = async (generate) => {
    if (!resetOpen) return;
    try {
      const res = await api.post(`/users/${resetOpen.id}/reset-password`, { generate });
      toast.success('Password reset');
      setCredsToShow({ login_id: res.data.login_id, password: res.data.new_password });
      setResetOpen(null);
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed');
    }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div className="space-y-6" data-testid="user-management-panel">
      <Tabs defaultValue="users" className="space-y-4">
        <TabsList className="bg-secondary">
          <TabsTrigger value="users" data-testid="um-tab-users"><ShieldCheck className="w-3.5 h-3.5 mr-1.5" />Users</TabsTrigger>
          <TabsTrigger value="logs" data-testid="um-tab-logs"><ClipboardList className="w-3.5 h-3.5 mr-1.5" />Login Activity</TabsTrigger>
        </TabsList>

        <TabsContent value="users">
          <Card className="border-border">
            <CardHeader className="flex flex-row items-center justify-between gap-3 flex-wrap">
              <CardTitle className="font-heading text-base font-semibold tracking-wide uppercase">Users</CardTitle>
              <div className="flex flex-1 gap-2 items-center max-w-2xl">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, login_id, email" className="pl-9 bg-secondary" data-testid="user-search" />
                </div>
                <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="h-10 rounded-md border border-border bg-secondary px-2 text-sm" data-testid="user-role-filter">
                  <option value="">All roles</option>
                  <option value="owner">Owner</option>
                  <option value="manager">Manager</option>
                  <option value="trainer">Trainer</option>
                  <option value="front_desk">Front Desk</option>
                </select>
                <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-10 rounded-md border border-border bg-secondary px-2 text-sm" data-testid="user-status-filter">
                  <option value="">All status</option>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
              <Button onClick={openCreate} data-testid="add-user-btn"><UserPlus className="w-4 h-4 mr-1.5" />Add User</Button>
            </CardHeader>
            <CardContent>
              {credsToShow && (
                <div className="mb-4">
                  <CredentialDisplay loginId={credsToShow.login_id} password={credsToShow.password} onClose={() => setCredsToShow(null)} />
                </div>
              )}
              <div className="overflow-x-auto rounded-md border border-border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Login ID</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Last Login</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users.length === 0 && (
                      <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-8">No users found</TableCell></TableRow>
                    )}
                    {users.map((u) => (
                      <TableRow key={u.id} data-testid={`user-row-${u.login_id}`}>
                        <TableCell>
                          <div className="font-medium">{u.full_name}</div>
                          <div className="text-xs text-muted-foreground">{u.email || u.mobile || '—'}</div>
                        </TableCell>
                        <TableCell className="font-mono text-xs">{u.login_id}</TableCell>
                        <TableCell><Badge variant="outline" className="text-xs">{ROLE_LABELS[u.role] || u.role}</Badge></TableCell>
                        <TableCell>
                          <Badge variant="outline" className={`text-xs ${u.status === 'Active' ? 'bg-green-500/10 text-green-400 border-green-500/20' : 'bg-zinc-500/10 text-zinc-400 border-zinc-500/20'}`}>
                            {u.status || 'Active'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">{formatDate(u.last_login)}</TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex gap-1">
                            <Button size="icon" variant="ghost" onClick={() => openEdit(u)} title="Edit" data-testid={`edit-user-${u.login_id}`}><Edit className="w-3.5 h-3.5" /></Button>
                            <Button size="icon" variant="ghost" onClick={() => doToggleStatus(u)} title="Toggle status" data-testid={`toggle-status-${u.login_id}`}><Power className="w-3.5 h-3.5" /></Button>
                            <Button size="icon" variant="ghost" onClick={() => setResetOpen(u)} title="Reset password" data-testid={`reset-pwd-${u.login_id}`}><KeyRound className="w-3.5 h-3.5" /></Button>
                            <Button size="icon" variant="ghost" onClick={() => setConfirmDelete(u)} title="Delete" data-testid={`delete-user-${u.login_id}`}><Trash2 className="w-3.5 h-3.5 text-red-400" /></Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="logs">
          <Card className="border-border">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="font-heading text-base font-semibold tracking-wide uppercase">Login Activity</CardTitle>
              <Button size="sm" variant="outline" onClick={fetchLogs} data-testid="refresh-logs-btn"><RefreshCw className="w-3.5 h-3.5 mr-1.5" />Refresh</Button>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto rounded-md border border-border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>When</TableHead>
                      <TableHead>Login ID</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Reason</TableHead>
                      <TableHead>IP</TableHead>
                      <TableHead>Device / Browser</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {logs.length === 0 && <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-8">No login activity yet</TableCell></TableRow>}
                    {logs.map((l) => (
                      <TableRow key={l.id} data-testid={`log-row-${l.id}`}>
                        <TableCell className="text-xs">{formatDate(l.at)}</TableCell>
                        <TableCell className="text-xs font-mono">{l.login_id || '—'}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={`text-xs ${l.success ? 'bg-green-500/10 text-green-400 border-green-500/20' : 'bg-red-500/10 text-red-400 border-red-500/20'}`}>
                            {l.success ? 'Success' : 'Failed'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs">{l.reason || '—'}</TableCell>
                        <TableCell className="text-xs font-mono">{l.ip || '—'}</TableCell>
                        <TableCell className="text-xs text-muted-foreground truncate max-w-xs" title={l.user_agent}>{l.user_agent || '—'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Create / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto" data-testid="user-dialog">
          <DialogHeader>
            <DialogTitle className="font-heading uppercase tracking-wide">{editingUser ? 'Edit User' : 'Create User'}</DialogTitle>
          </DialogHeader>
          {form && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-xs uppercase tracking-wide text-muted-foreground">Full Name *</Label>
                  <Input value={form.full_name} onChange={(e) => setForm({...form, full_name: e.target.value})} className="bg-secondary" data-testid="user-form-name" />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs uppercase tracking-wide text-muted-foreground">Mobile Number</Label>
                  <Input value={form.mobile} onChange={(e) => setForm({...form, mobile: e.target.value})} className="bg-secondary" data-testid="user-form-mobile" />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs uppercase tracking-wide text-muted-foreground">Email (optional)</Label>
                  <Input value={form.email} onChange={(e) => setForm({...form, email: e.target.value})} className="bg-secondary" data-testid="user-form-email" />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs uppercase tracking-wide text-muted-foreground">Login ID *</Label>
                  <Input value={form.login_id} disabled={!!editingUser} onChange={(e) => setForm({...form, login_id: e.target.value.toLowerCase().trim()})} className="bg-secondary font-mono" data-testid="user-form-login-id" />
                </div>
                {!editingUser && (
                  <>
                    <div className="space-y-2">
                      <Label className="text-xs uppercase tracking-wide text-muted-foreground">Password *</Label>
                      <div className="flex gap-2">
                        <Input value={form.password} onChange={(e) => setForm({...form, password: e.target.value})} className="bg-secondary font-mono" data-testid="user-form-password" />
                        <Button type="button" size="sm" variant="outline" onClick={generatePassword} data-testid="generate-password-btn"><Sparkles className="w-3.5 h-3.5 mr-1.5" />Generate</Button>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs uppercase tracking-wide text-muted-foreground">Confirm Password *</Label>
                      <Input value={form.confirm_password} onChange={(e) => setForm({...form, confirm_password: e.target.value})} className="bg-secondary font-mono" data-testid="user-form-confirm-password" />
                    </div>
                  </>
                )}
                <div className="space-y-2">
                  <Label className="text-xs uppercase tracking-wide text-muted-foreground">Role</Label>
                  <select value={form.role} onChange={(e) => onRoleChange(e.target.value)} className="w-full h-10 rounded-md border border-border bg-secondary px-3 text-sm" data-testid="user-form-role">
                    <option value="owner">Owner</option>
                    <option value="manager">Manager</option>
                    <option value="trainer">Trainer</option>
                    <option value="front_desk">Front Desk</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs uppercase tracking-wide text-muted-foreground">Status</Label>
                  <select value={form.status} onChange={(e) => setForm({...form, status: e.target.value})} className="w-full h-10 rounded-md border border-border bg-secondary px-3 text-sm" data-testid="user-form-status">
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>

              {/* Permissions grid */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-xs uppercase tracking-wide text-muted-foreground">Custom Permissions</Label>
                  <button type="button" onClick={() => setForm({...form, permissions: roleDefaults[form.role] || []})} className="text-xs text-primary underline" data-testid="reset-perms-btn">Reset to {ROLE_LABELS[form.role]} defaults</button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 p-4 rounded-md border border-border bg-card/40 max-h-[40vh] overflow-y-auto" data-testid="permissions-grid">
                  {Object.entries(grouped).map(([group, perms]) => (
                    <div key={group} className="space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-primary">{group}</p>
                      <div className="space-y-1.5">
                        {perms.map((p) => (
                          <label key={p.key} className="flex items-center gap-2 text-xs cursor-pointer">
                            <input
                              type="checkbox"
                              checked={form.permissions.includes(p.key)}
                              onChange={() => togglePerm(p.key)}
                              className="w-3.5 h-3.5 accent-primary"
                              data-testid={`perm-${p.key}`}
                            />
                            <span>{p.label}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={() => setDialogOpen(false)} data-testid="user-dialog-cancel">Cancel</Button>
            <Button onClick={submit} data-testid="user-dialog-save">{editingUser ? 'Save Changes' : 'Create User'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reset password dialog */}
      <Dialog open={!!resetOpen} onOpenChange={(o) => !o && setResetOpen(null)}>
        <DialogContent data-testid="reset-password-dialog">
          <DialogHeader>
            <DialogTitle className="font-heading uppercase tracking-wide">Reset Password</DialogTitle>
          </DialogHeader>
          {resetOpen && (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">Reset password for <span className="font-mono text-primary">{resetOpen.login_id}</span></p>
              <p className="text-xs text-muted-foreground">A new auto-generated password will replace the existing one. Old credentials will stop working immediately.</p>
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={() => setResetOpen(null)}>Cancel</Button>
            <Button onClick={() => doResetPassword(true)} data-testid="confirm-reset-pwd-btn"><Sparkles className="w-3.5 h-3.5 mr-1.5" />Generate & Reset</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <Dialog open={!!confirmDelete} onOpenChange={(o) => !o && setConfirmDelete(null)}>
        <DialogContent data-testid="delete-user-dialog">
          <DialogHeader>
            <DialogTitle className="font-heading uppercase tracking-wide text-red-400">Delete User</DialogTitle>
          </DialogHeader>
          {confirmDelete && (
            <p className="text-sm">Permanently delete <span className="font-mono">{confirmDelete.login_id}</span>? This cannot be undone.</p>
          )}
          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={() => setConfirmDelete(null)}>Cancel</Button>
            <Button variant="destructive" onClick={doDelete} data-testid="confirm-delete-user-btn">Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
