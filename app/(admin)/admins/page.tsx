'use client';
import { useEffect, useState, useCallback } from 'react';
import adminApi from '@/lib/api';
import { useAdminAuth } from '@/lib/AdminAuthContext';
import { Modal } from '@/components/Modal';
import { Pagination } from '@/components/Pagination';
import { ActionButton } from '@/components/ActionButton';
import PasswordInput from '@/components/PasswordInput';
import { useToast } from '@/components/Toast';
import { Plus, Edit2, Shield } from 'lucide-react';

interface Admin {
  _id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'PLATFORM_SUPER_ADMIN' | 'PLATFORM_ADMIN' | 'SUPER_ADMIN' | 'ADMIN';
  permissions: string[];
  isActive: boolean;
  twoFactorEnabled?: boolean;
  createdAt: string;
}

const isSuperAdminRole = (role?: string) =>
  role === 'PLATFORM_SUPER_ADMIN' || role === 'SUPER_ADMIN';

const ALL_PERMISSIONS = [
  'platform:stats', 'users:manage', 'businesses:manage', 'plans:manage',
  'subscriptions:manage', 'payments:view', 'audit:view', 'admins:manage',
  'platform:settings', 'support:manage', 'notifications:manage',
];

export default function AdminsPage() {
  const { can, admin: me } = useAdminAuth();
  const { toast } = useToast();
  const [admins, setAdmins] = useState<Admin[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Admin | null>(null);
  const [form, setForm] = useState({ email: '', password: '', firstName: '', lastName: '', role: 'PLATFORM_ADMIN', permissions: ['platform:stats'] as string[] });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async (p = 1) => {
    setLoading(true); setError('');
    try {
      const res = await adminApi.get('/admins', { params: { page: p, limit: 20 } });
      setAdmins(res.data.data.admins || []);
      setPages(res.data.data.pages || 1);
      setPage(p);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load admins');
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(1); }, [load]);

  async function handleCreate() {
    if (form.password.length < 12) {
      toast('Password must be at least 12 characters', 'error');
      return;
    }
    setSaving(true);
    try {
      await adminApi.post('/admins', form);
      toast('Admin created successfully', 'success');
      setCreateOpen(false);
      setForm({ email: '', password: '', firstName: '', lastName: '', role: 'PLATFORM_ADMIN', permissions: ['platform:stats'] });
      load(1);
    } catch (err: any) {
      toast(err.response?.data?.message || 'Failed to create admin', 'error');
    } finally { setSaving(false); }
  }

  async function handleUpdate() {
    if (!editTarget) return;
    setSaving(true);
    try {
      await adminApi.patch(`/admins/${editTarget._id}`, {
        permissions: form.permissions,
        role: form.role,
        isActive: editTarget.isActive,
      });
      toast('Admin updated successfully', 'success');
      setEditTarget(null);
      load(page);
    } catch (err: any) {
      toast(err.response?.data?.message || 'Failed to update admin', 'error');
    } finally { setSaving(false); }
  }

  function openEdit(a: Admin) {
    setEditTarget(a);
    setForm((f) => ({ ...f, permissions: [...a.permissions], role: a.role }));
  }

  const togglePerm = (p: string, cur: string[]) =>
    cur.includes(p) ? cur.filter((x) => x !== p) : [...cur, p];

  if (!can('admins:manage')) return <div className="text-red-600 p-6">Access denied</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Platform Admins</h1>
          <p className="text-sm text-slate-500 mt-1">Manage admin accounts and permissions</p>
        </div>
        {isSuperAdminRole(me?.role) && (
          <button onClick={() => setCreateOpen(true)} className="btn-primary text-sm">
            <Plus size={16} /> New Admin
          </button>
        )}
      </div>

      {error && <div className="rounded-lg bg-red-50 border border-red-200 p-4 text-sm text-red-700">{error}</div>}

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                {['Name', 'Email', 'Role', 'Permissions', '2FA', 'Status', ''].map((h) => (
                  <th key={h} className="table-header">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-400">Loading…</td></tr>
              ) : admins.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-400">No admins found</td></tr>
              ) : admins.map((a) => (
                <tr key={a._id} className="hover:bg-slate-50">
                  <td className="table-cell font-medium text-slate-900">{a.firstName} {a.lastName}</td>
                  <td className="table-cell text-slate-600">{a.email}</td>
                  <td className="table-cell">
                    <span className={`badge ${isSuperAdminRole(a.role) ? 'bg-purple-50 text-purple-700' : 'bg-slate-100 text-slate-700'}`}>
                      {isSuperAdminRole(a.role) && <Shield size={10} className="mr-1" />}{a.role}
                    </span>
                  </td>
                  <td className="table-cell text-slate-500 text-xs">{isSuperAdminRole(a.role) ? 'All' : a.permissions.length > 0 ? `${a.permissions.length} perms` : 'None'}</td>
                  <td className="table-cell">
                    <span className={`text-xs ${a.twoFactorEnabled ? 'text-green-600 font-medium' : 'text-slate-400'}`}>{a.twoFactorEnabled ? 'Enabled' : 'Disabled'}</span>
                  </td>
                  <td className="table-cell">
                    <span className={`badge ${a.isActive ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                      {a.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="table-cell text-right whitespace-nowrap">
                    {isSuperAdminRole(me?.role) && a._id !== me?._id && (
                      <ActionButton
                        variant="edit"
                        onClick={() => openEdit(a)}
                        title="Edit Admin"
                      >
                        <Edit2 size={18} />
                      </ActionButton>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination page={page} pages={pages} onPage={(p) => load(p)} />
      </div>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Platform Admin" size="md">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">First Name</label><input className="input" value={form.firstName} onChange={(e) => setForm((f) => ({ ...f, firstName: e.target.value }))} /></div>
            <div><label className="label">Last Name</label><input className="input" value={form.lastName} onChange={(e) => setForm((f) => ({ ...f, lastName: e.target.value }))} /></div>
          </div>
          <div><label className="label">Email</label><input className="input" type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} /></div>
          <div><label className="label">Password (min 12 chars)</label><PasswordInput autoComplete="new-password" value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} /></div>
          <div>
            <label className="label">Role</label>
            <select className="input" value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}>
              <option value="PLATFORM_ADMIN">PLATFORM_ADMIN</option>
              <option value="PLATFORM_SUPER_ADMIN">PLATFORM_SUPER_ADMIN</option>
            </select>
          </div>
          {!isSuperAdminRole(form.role) && (
            <div>
              <label className="label">Permissions</label>
              <div className="grid grid-cols-2 gap-2 mt-1">
                {ALL_PERMISSIONS.map((p) => (
                  <label key={p} className="flex items-center gap-2 text-sm cursor-pointer">
                    <input type="checkbox" checked={form.permissions.includes(p)} onChange={() => setForm((f) => ({ ...f, permissions: togglePerm(p, f.permissions) }))} />
                    {p}
                  </label>
                ))}
              </div>
            </div>
          )}
          <div className="flex gap-2 justify-end pt-2">
            <button onClick={() => setCreateOpen(false)} className="btn-ghost" disabled={saving}>Cancel</button>
            <button onClick={handleCreate} className="btn-primary" disabled={saving}>{saving ? 'Creating…' : 'Create Admin'}</button>
          </div>
        </div>
      </Modal>

      <Modal open={!!editTarget} onClose={() => setEditTarget(null)} title={`Edit ${editTarget?.firstName} ${editTarget?.lastName}`} size="md">
        {editTarget && (
          <div className="space-y-4">
            <div>
              <label className="label">Role</label>
              <select className="input" value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}>
                <option value="PLATFORM_ADMIN">PLATFORM_ADMIN</option>
                <option value="PLATFORM_SUPER_ADMIN">PLATFORM_SUPER_ADMIN</option>
              </select>
            </div>
            {!isSuperAdminRole(form.role) && (
              <div>
                <label className="label">Permissions</label>
                <div className="grid grid-cols-2 gap-2 mt-1">
                  {ALL_PERMISSIONS.map((p) => (
                    <label key={p} className="flex items-center gap-2 text-sm cursor-pointer">
                      <input type="checkbox" checked={form.permissions.includes(p)} onChange={() => setForm((f) => ({ ...f, permissions: togglePerm(p, f.permissions) }))} />
                      {p}
                    </label>
                  ))}
                </div>
              </div>
            )}
            <div className="flex items-center gap-2">
              <input type="checkbox" id="isActive" checked={editTarget.isActive} onChange={(e) => setEditTarget((a) => (a ? { ...a, isActive: e.target.checked } : null))} />
              <label htmlFor="isActive" className="text-sm">Active</label>
            </div>
            <div className="flex gap-2 justify-end pt-2">
              <button onClick={() => setEditTarget(null)} className="btn-ghost" disabled={saving}>Cancel</button>
              <button onClick={handleUpdate} className="btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save Changes'}</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
