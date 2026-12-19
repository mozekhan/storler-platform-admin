'use client';
import { useState, useEffect, useCallback } from 'react';
import adminApi from '@/lib/api';
import { formatDate } from '@/lib/format';
import { ConfirmModal, Modal } from '@/components/Modal';
import { Pagination } from '@/components/Pagination';
import { ActionButton, ActionButtonGroup } from '@/components/ActionButton';
import { useToast } from '@/components/Toast';
import { Search, User as UserIcon, Eye, Trash2 } from 'lucide-react';

export default function AdminUsersPage() {
  const { toast } = useToast();
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [confirmTarget, setConfirmTarget] = useState<any | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const [updating, setUpdating] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [selectedUser, setSelectedUser] = useState<any | null>(null);

  const load = useCallback(async (p = 1) => {
    setLoading(true);
    setError('');
    try {
      const params: any = { page: p, limit: 20 };
      if (search) params.search = search;
      if (filter !== 'all') params.isActive = filter === 'active' ? 'true' : 'false';
      const res = await adminApi.get('/users', { params });
      setUsers(res.data.data.users || []);
      setPages(res.data.data.pages || 1);
      setPage(p);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }, [search, filter]);

  useEffect(() => {
    const t = setTimeout(() => load(1), 300);
    return () => clearTimeout(t);
  }, [load]);

  const handleToggleStatus = async () => {
    if (!confirmTarget) return;
    setUpdating(true);
    try {
      await adminApi.patch(`/users/${confirmTarget._id}/status`, { isActive: !confirmTarget.isActive });
      toast(confirmTarget.isActive ? 'User deactivated' : 'User reactivated', 'success');
      setConfirmTarget(null);
      await load(page);
    } catch (err: any) {
      toast(err.response?.data?.message || 'Failed to update user status', 'error');
    } finally {
      setUpdating(false);
    }
  };

  const handleDeleteUser = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminApi.delete(`/users/${deleteTarget._id}`);
      toast(`Deleted ${deleteTarget.firstName} ${deleteTarget.lastName}`, 'success');
      setDeleteTarget(null);
      if (selectedUser?._id === deleteTarget._id) setSelectedUser(null);
      await load(page);
    } catch (err: any) {
      toast(err.response?.data?.message || 'Failed to delete user', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Users</h1>
        <p className="text-sm text-slate-500 mt-1">All registered users across the platform</p>
      </div>

      <div className="card p-4 flex gap-3 items-center flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="input pl-9" placeholder="Search by name or email…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="input w-auto" value={filter} onChange={(e) => setFilter(e.target.value as any)}>
          <option value="all">All</option>
          <option value="active">Active only</option>
          <option value="inactive">Inactive only</option>
        </select>
      </div>

      {error && <div className="rounded-lg bg-red-50 border border-red-200 p-4 text-sm text-red-700">{error}</div>}

      <div className="card overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-500">Loading…</div>
        ) : users.length === 0 ? (
          <div className="p-12 text-center">
            <UserIcon size={48} className="mx-auto text-slate-300 mb-4" />
            <p className="text-slate-500">No users found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="table-header">Name</th>
                  <th className="table-header">Email</th>
                  <th className="table-header">Role</th>
                  <th className="table-header">Businesses</th>
                  <th className="table-header">Status</th>
                  <th className="table-header">Created</th>
                  <th className="table-header">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u._id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50">
                    <td className="table-cell font-medium">{u.firstName} {u.lastName}</td>
                    <td className="table-cell text-slate-500">{u.email}</td>
                    <td className="table-cell"><span className="badge bg-slate-100 text-slate-700">{u.role?.replace(/_/g, ' ')}</span></td>
                    <td className="table-cell text-slate-500">
                      {!u.businesses || u.businesses.length === 0 ? '—' : u.businesses.map((b: any) => b.name).join(', ')}
                    </td>
                    <td className="table-cell">
                      <span className={`badge ${u.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                        {u.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="table-cell text-slate-500">{formatDate(u.createdAt)}</td>
                    <td className="table-cell whitespace-nowrap">
                      <ActionButtonGroup className="justify-start">
                        <ActionButton
                          variant="view"
                          onClick={() => setSelectedUser(u)}
                          title="View user details"
                        >
                          <Eye size={18} />
                        </ActionButton>
                        <button
                          type="button"
                          onClick={() => setConfirmTarget(u)}
                          className={`${
                            u.isActive
                              ? 'bg-amber-50 text-amber-700 border-amber-200/80 hover:bg-amber-100'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200/80 hover:bg-emerald-100'
                          } inline-flex items-center justify-center min-h-[40px] px-3.5 py-2 rounded-[10px] border text-xs font-semibold transition-all duration-150 shrink-0 whitespace-nowrap`}
                        >
                          {u.isActive ? 'Deactivate' : 'Reactivate'}
                        </button>
                        <ActionButton
                          variant="delete"
                          onClick={() => setDeleteTarget(u)}
                          title="Delete user permanently"
                        >
                          <Trash2 size={18} />
                        </ActionButton>
                      </ActionButtonGroup>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={page} pages={pages} onPage={(p) => load(p)} />
      </div>

      <ConfirmModal
        open={!!confirmTarget}
        onClose={() => setConfirmTarget(null)}
        onConfirm={handleToggleStatus}
        title={confirmTarget?.isActive ? 'Deactivate User' : 'Reactivate User'}
        message={confirmTarget?.isActive ? `Deactivate ${confirmTarget?.firstName} ${confirmTarget?.lastName}? They will not be able to sign in.` : `Reactivate ${confirmTarget?.firstName} ${confirmTarget?.lastName}?`}
        confirmLabel={confirmTarget?.isActive ? 'Deactivate' : 'Reactivate'}
        confirmClass={confirmTarget?.isActive ? 'btn-danger' : 'btn-primary'}
        loading={updating}
      />

      <ConfirmModal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteUser}
        title="Delete User Permanently"
        message={`Permanently delete ${deleteTarget?.firstName} ${deleteTarget?.lastName} (${deleteTarget?.email})? Their account access and memberships will be permanently removed.`}
        confirmLabel="Delete Permanently"
        confirmClass="btn-danger"
        loading={deleting}
      />

      <Modal open={!!selectedUser} onClose={() => setSelectedUser(null)} title="User Details" size="md">
        {selectedUser && (
          <div className="space-y-3 text-sm">
            <div><span className="text-slate-500">Name:</span> <span className="font-medium">{selectedUser.firstName} {selectedUser.lastName}</span></div>
            <div><span className="text-slate-500">Email:</span> <span className="font-medium">{selectedUser.email}</span></div>
            <div><span className="text-slate-500">Role:</span> <span className="font-medium">{selectedUser.role}</span></div>
            <div><span className="text-slate-500">Status:</span> <span className="font-medium">{selectedUser.isActive ? 'Active' : 'Inactive'}</span></div>
            <div><span className="text-slate-500">Created:</span> <span className="font-medium">{formatDate(selectedUser.createdAt)}</span></div>
            <div>
              <span className="text-slate-500 block mb-1">Businesses:</span>
              {selectedUser.businesses?.length ? (
                <ul className="list-disc pl-5 space-y-1">
                  {selectedUser.businesses.map((b: any) => <li key={b._id || b.name}>{b.name}</li>)}
                </ul>
              ) : <span className="text-slate-400">None</span>}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
