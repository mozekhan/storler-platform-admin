'use client';
import { useState, useEffect, useCallback } from 'react';
import adminApi from '@/lib/api';
import { formatDate } from '@/lib/format';
import { ConfirmModal, Modal } from '@/components/Modal';
import { Pagination } from '@/components/Pagination';
import { ActionButton, ActionButtonGroup } from '@/components/ActionButton';
import { useToast } from '@/components/Toast';
import { Search, Building2, Eye } from 'lucide-react';

export default function AdminBusinessesPage() {
  const { toast } = useToast();
  const [businesses, setBusinesses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [confirmTarget, setConfirmTarget] = useState<any | null>(null);
  const [updating, setUpdating] = useState(false);
  const [selectedBiz, setSelectedBiz] = useState<any | null>(null);
  const [bizStores, setBizStores] = useState<any[]>([]);
  const [loadingStores, setLoadingStores] = useState(false);

  const load = useCallback(async (p = 1) => {
    setLoading(true);
    setError('');
    try {
      const params: any = { page: p, limit: 20 };
      if (search) params.search = search;
      if (filter !== 'all') params.isActive = filter === 'active' ? 'true' : 'false';
      const res = await adminApi.get('/businesses', { params });
      setBusinesses(res.data.data.businesses || []);
      setPages(res.data.data.pages || 1);
      setPage(p);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load businesses');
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
      await adminApi.patch(`/businesses/${confirmTarget._id}/status`, { isActive: !confirmTarget.isActive });
      toast(confirmTarget.isActive ? 'Business suspended' : 'Business reactivated', 'success');
      setConfirmTarget(null);
      await load(page);
    } catch (err: any) {
      toast(err.response?.data?.message || 'Failed to update business status', 'error');
    } finally {
      setUpdating(false);
    }
  };

  const openDetails = async (b: any) => {
    setSelectedBiz(b);
    setBizStores([]);
    setLoadingStores(true);
    try {
      const res = await adminApi.get('/stores', { params: { businessId: b._id, limit: 50 } });
      setBizStores(res.data.data.stores || []);
    } catch {
      // ignore
    } finally {
      setLoadingStores(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Businesses</h1>
        <p className="text-sm text-slate-500 mt-1">All businesses on the platform</p>
      </div>

      <div className="card p-4 flex gap-3 items-center flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="input pl-9" placeholder="Search by name or slug…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="input w-auto" value={filter} onChange={(e) => setFilter(e.target.value as any)}>
          <option value="all">All</option>
          <option value="active">Active</option>
          <option value="inactive">Suspended</option>
        </select>
      </div>

      {error && <div className="rounded-lg bg-red-50 border border-red-200 p-4 text-sm text-red-700">{error}</div>}

      <div className="card overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-500">Loading…</div>
        ) : businesses.length === 0 ? (
          <div className="p-12 text-center">
            <Building2 size={48} className="mx-auto text-slate-300 mb-4" />
            <p className="text-slate-500">No businesses found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="table-header">Name</th>
                  <th className="table-header">Owner</th>
                  <th className="table-header">Plan</th>
                  <th className="table-header text-right">Stores</th>
                  <th className="table-header text-right">Products</th>
                  <th className="table-header">Status</th>
                  <th className="table-header">Created</th>
                  <th className="table-header">Actions</th>
                </tr>
              </thead>
              <tbody>
                {businesses.map((b) => (
                  <tr key={b._id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50">
                    <td className="table-cell font-medium">
                      <div>{b.name}</div>
                      <div className="text-xs text-slate-400">{b.slug}</div>
                    </td>
                    <td className="table-cell text-slate-500">
                      {b.ownerId ? `${b.ownerId.firstName} ${b.ownerId.lastName}` : '—'}
                    </td>
                    <td className="table-cell">
                      {b.subscription ? (
                        <span className="badge bg-indigo-100 text-indigo-700">{b.subscription.planCode}</span>
                      ) : (
                        <span className="badge bg-slate-100 text-slate-500">None</span>
                      )}
                    </td>
                    <td className="table-cell text-right">{b.storeCount}</td>
                    <td className="table-cell text-right">{b.productCount}</td>
                    <td className="table-cell">
                      <span className={`badge ${b.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                        {b.isActive ? 'Active' : 'Suspended'}
                      </span>
                    </td>
                    <td className="table-cell text-slate-500">{formatDate(b.createdAt)}</td>
                    <td className="table-cell whitespace-nowrap">
                      <ActionButtonGroup className="justify-start">
                        <ActionButton
                          variant="view"
                          onClick={() => openDetails(b)}
                          title="View stores & details"
                        >
                          <Eye size={18} />
                        </ActionButton>
                        <button
                          type="button"
                          onClick={() => setConfirmTarget(b)}
                          className={`${
                            b.isActive
                              ? 'bg-amber-50 text-amber-700 border-amber-200/80 hover:bg-amber-100'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200/80 hover:bg-emerald-100'
                          } inline-flex items-center justify-center min-h-[40px] px-3.5 py-2 rounded-[10px] border text-xs font-semibold transition-all duration-150 shrink-0 whitespace-nowrap`}
                        >
                          {b.isActive ? 'Suspend' : 'Reactivate'}
                        </button>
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
        title={confirmTarget?.isActive ? 'Suspend Business' : 'Reactivate Business'}
        message={confirmTarget?.isActive ? `Suspend "${confirmTarget?.name}"? Users will lose access.` : `Reactivate "${confirmTarget?.name}"?`}
        confirmLabel={confirmTarget?.isActive ? 'Suspend' : 'Reactivate'}
        confirmClass={confirmTarget?.isActive ? 'btn-danger' : 'btn-primary'}
        loading={updating}
      />

      <Modal open={!!selectedBiz} onClose={() => setSelectedBiz(null)} title={selectedBiz?.name || 'Business Details'} size="md">
        {selectedBiz && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-2">
              <div><span className="text-slate-500">Slug:</span> <span className="font-mono">{selectedBiz.slug}</span></div>
              <div><span className="text-slate-500">Plan:</span> <span className="font-medium">{selectedBiz.subscription?.planCode || 'None'}</span></div>
              <div><span className="text-slate-500">Products:</span> <span className="font-medium">{selectedBiz.productCount}</span></div>
              <div><span className="text-slate-500">Created:</span> <span className="font-medium">{formatDate(selectedBiz.createdAt)}</span></div>
            </div>
            <div>
              <h3 className="font-medium text-slate-700 mb-2">Stores ({bizStores.length})</h3>
              {loadingStores ? (
                <p className="text-slate-400">Loading stores…</p>
              ) : bizStores.length === 0 ? (
                <p className="text-slate-400">No stores found</p>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                  {bizStores.map((s) => (
                    <div key={s._id} className="p-2.5 flex justify-between items-center">
                      <div>
                        <div className="font-medium">{s.name}</div>
                        {s.address && <div className="text-xs text-slate-400">{s.address}</div>}
                      </div>
                      <span className={`badge ${s.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                        {s.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
