'use client';
import { useState, useEffect, useCallback } from 'react';
import adminApi from '@/lib/api';
import { formatDate } from '@/lib/format';
import { Modal, ConfirmModal } from '@/components/Modal';
import { Pagination } from '@/components/Pagination';
import { useToast } from '@/components/Toast';
import { Search, CreditCard, Plus } from 'lucide-react';

export default function SubscriptionsPage() {
  const { toast } = useToast();
  const [subs, setSubs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [planFilter, setPlanFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [showGrant, setShowGrant] = useState(false);
  const [grant, setGrant] = useState({ businessId: '', planCode: '', durationDays: 30 });
  const [businesses, setBusinesses] = useState<any[]>([]);
  const [plans, setPlans] = useState<any[]>([]);
  const [granting, setGranting] = useState(false);

  const [extendTarget, setExtendTarget] = useState<any | null>(null);
  const [extendDays, setExtendDays] = useState(30);
  const [extending, setExtending] = useState(false);

  const [cancelTarget, setCancelTarget] = useState<any | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const load = useCallback(async (p = 1) => {
    setLoading(true);
    setError('');
    try {
      const params: any = { page: p, limit: 20 };
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;
      if (planFilter) params.planCode = planFilter;
      const res = await adminApi.get('/subscriptions', { params });
      setSubs(res.data.data.subscriptions || []);
      setPages(res.data.data.pagination?.pages ?? res.data.data.pages ?? 1);
      setPage(p);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load subscriptions');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, planFilter]);

  const loadReferenceData = useCallback(async () => {
    try {
      const [b, p] = await Promise.all([
        adminApi.get('/businesses', { params: { limit: 100 } }),
        adminApi.get('/plans'),
      ]);
      setBusinesses(b.data.data.businesses || []);
      setPlans((p.data.data || []).filter((x: any) => x.isActive));
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => load(1), 300);
    return () => clearTimeout(t);
  }, [load]);

  useEffect(() => {
    loadReferenceData();
  }, [loadReferenceData]);

  const handleGrant = async () => {
    if (!grant.businessId || !grant.planCode) {
      toast('Business and plan are required', 'error');
      return;
    }
    setGranting(true);
    try {
      await adminApi.post('/subscriptions/grant', grant);
      toast('Subscription granted', 'success');
      setShowGrant(false);
      setGrant({ businessId: '', planCode: '', durationDays: 30 });
      await load(1);
    } catch (err: any) {
      toast(err.response?.data?.message || 'Grant failed', 'error');
    } finally {
      setGranting(false);
    }
  };

  const handleExtend = async () => {
    if (!extendTarget || !extendDays || extendDays <= 0) return;
    setExtending(true);
    try {
      await adminApi.post(`/subscriptions/${extendTarget._id}/extend`, { days: Number(extendDays) });
      toast(`Extended by ${extendDays} days`, 'success');
      setExtendTarget(null);
      await load(page);
    } catch (err: any) {
      toast(err.response?.data?.message || 'Extend failed', 'error');
    } finally {
      setExtending(false);
    }
  };

  const handleCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await adminApi.post(`/subscriptions/${cancelTarget._id}/cancel`, { reason: 'Cancelled by platform admin' });
      toast('Subscription cancelled', 'success');
      setCancelTarget(null);
      await load(page);
    } catch (err: any) {
      toast(err.response?.data?.message || 'Cancel failed', 'error');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Subscriptions</h1>
          <p className="text-sm text-slate-500 mt-1">All active, past, and cancelled subscriptions</p>
        </div>
        <button className="btn-primary" onClick={() => setShowGrant(true)}>
          <Plus size={16} />
          Grant subscription
        </button>
      </div>

      <div className="card p-4 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="input pl-9" placeholder="Search by business name…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="input w-auto" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All statuses</option>
          <option value="TRIAL">Trial</option>
          <option value="ACTIVE">Active</option>
          <option value="PAST_DUE">Past Due</option>
          <option value="CANCELLED">Cancelled</option>
          <option value="EXPIRED">Expired</option>
        </select>
        <select className="input w-auto" value={planFilter} onChange={(e) => setPlanFilter(e.target.value)}>
          <option value="">All plans</option>
          {plans.map((p) => (
            <option key={p.code} value={p.code}>{p.name} ({p.code})</option>
          ))}
        </select>
      </div>

      {error && <div className="rounded-lg bg-red-50 border border-red-200 p-4 text-sm text-red-700">{error}</div>}

      <div className="card overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-500">Loading…</div>
        ) : subs.length === 0 ? (
          <div className="p-12 text-center">
            <CreditCard size={48} className="mx-auto text-slate-300 mb-4" />
            <p className="text-slate-500">No subscriptions found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="table-header">Business</th>
                  <th className="table-header">Plan</th>
                  <th className="table-header">Provider</th>
                  <th className="table-header">Status</th>
                  <th className="table-header">Period End</th>
                  <th className="table-header">Actions</th>
                </tr>
              </thead>
              <tbody>
                {subs.map((s) => {
                  const statusColor = {
                    ACTIVE: 'bg-green-100 text-green-700',
                    TRIAL: 'bg-blue-100 text-blue-700',
                    PAST_DUE: 'bg-amber-100 text-amber-700',
                    CANCELLED: 'bg-slate-100 text-slate-700',
                    EXPIRED: 'bg-red-100 text-red-700',
                  }[s.status as string] || 'bg-slate-100 text-slate-700';
                  return (
                    <tr key={s._id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50">
                      <td className="table-cell font-medium">{s.businessId?.name || '—'}</td>
                      <td className="table-cell">
                        <span className="badge bg-indigo-100 text-indigo-700">{s.planCode}</span>
                      </td>
                      <td className="table-cell text-slate-500">{s.provider}</td>
                      <td className="table-cell">
                        <span className={`badge ${statusColor}`}>{s.status}</span>
                      </td>
                      <td className="table-cell text-slate-500">
                        {s.currentPeriodEnd ? formatDate(s.currentPeriodEnd) : '—'}
                      </td>
                      <td className="table-cell whitespace-nowrap">
                        <div className="inline-flex items-center gap-2 shrink-0 whitespace-nowrap">
                          <button
                            type="button"
                            className="inline-flex items-center justify-center min-h-[40px] px-3.5 py-2 rounded-[10px] border border-blue-200/80 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold transition-all duration-150 shrink-0 whitespace-nowrap"
                            onClick={() => { setExtendTarget(s); setExtendDays(30); }}
                          >
                            Extend
                          </button>
                          {!['CANCELLED', 'EXPIRED'].includes(s.status) && (
                            <button
                              type="button"
                              className="inline-flex items-center justify-center min-h-[40px] px-3.5 py-2 rounded-[10px] border border-red-200/80 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold transition-all duration-150 shrink-0 whitespace-nowrap"
                              onClick={() => setCancelTarget(s)}
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={page} pages={pages} onPage={(p) => load(p)} />
      </div>

      <Modal open={showGrant} onClose={() => setShowGrant(false)} title="Grant subscription" size="md">
        <div className="space-y-4">
          <div>
            <label className="label">Business</label>
            <select
              className="input"
              value={grant.businessId}
              onChange={(e) => setGrant({ ...grant, businessId: e.target.value })}
            >
              <option value="">Select business…</option>
              {businesses.map((b) => (
                <option key={b._id} value={b._id}>{b.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Plan</label>
            <select
              className="input"
              value={grant.planCode}
              onChange={(e) => setGrant({ ...grant, planCode: e.target.value })}
            >
              <option value="">Select plan…</option>
              {plans.map((p) => (
                <option key={p.code} value={p.code}>{p.name} ({p.code})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Duration (days)</label>
            <input
              type="number"
              className="input"
              min={1}
              value={grant.durationDays}
              onChange={(e) => setGrant({ ...grant, durationDays: Number(e.target.value) })}
            />
          </div>
          <div className="flex gap-3 pt-2">
            <button className="btn-secondary flex-1" onClick={() => setShowGrant(false)}>Cancel</button>
            <button className="btn-primary flex-1" onClick={handleGrant} disabled={granting}>
              {granting ? 'Granting…' : 'Grant'}
            </button>
          </div>
        </div>
      </Modal>

      <Modal open={!!extendTarget} onClose={() => setExtendTarget(null)} title="Extend Subscription" size="sm">
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            Extend subscription for <strong>{extendTarget?.businessId?.name}</strong> ({extendTarget?.planCode}).
          </p>
          <div>
            <label className="label">Days to extend</label>
            <input
              type="number"
              className="input"
              min={1}
              value={extendDays}
              onChange={(e) => setExtendDays(Number(e.target.value))}
            />
          </div>
          <div className="flex gap-2 justify-end">
            <button className="btn-ghost" onClick={() => setExtendTarget(null)} disabled={extending}>Cancel</button>
            <button className="btn-primary" onClick={handleExtend} disabled={extending}>
              {extending ? 'Extending…' : 'Extend'}
            </button>
          </div>
        </div>
      </Modal>

      <ConfirmModal
        open={!!cancelTarget}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleCancel}
        title="Cancel Subscription"
        message={`Cancel the ${cancelTarget?.planCode} subscription for "${cancelTarget?.businessId?.name}"?`}
        confirmLabel="Cancel Subscription"
        loading={cancelling}
      />
    </div>
  );
}
