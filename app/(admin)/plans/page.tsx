'use client';
import { useEffect, useState, useCallback } from 'react';
import adminApi from '@/lib/api';
import { formatCurrency } from '@/lib/format';
import { ConfirmModal } from '@/components/Modal';
import { ActionButton } from '@/components/ActionButton';
import { useToast } from '@/components/Toast';
import { Plus, Edit, Archive, Layers } from 'lucide-react';

interface Plan {
  _id: string;
  code: string;
  name: string;
  description?: string;
  tagline?: string;
  ctaLabel?: string;
  isHighlighted?: boolean;
  priceNGN: number;
  priceUSD: number;
  interval: 'MONTHLY' | 'YEARLY';
  trialDays: number;
  features: Record<string, boolean> | any;
  limits: Record<string, number> | any;
  isActive: boolean;
  isPublic: boolean;
  sortOrder: number;
}

const DEFAULT_PLAN = {
  code: '',
  name: '',
  description: '',
  priceNGN: 0,
  priceUSD: 0,
  interval: 'MONTHLY' as const,
  trialDays: 0,
  features: {
    warehouseManagement: false,
    multiStore: false,
    advancedReports: false,
    customProductFields: false,
    customPricing: false,
    apiAccess: false,
    enterpriseDashboard: false,
    aiProductStudio: false,
    productCatalogue: false,
    cataloguePdfExport: false,
    quotationManagement: false,
    quotationPdfExport: false,
    customDocumentTemplates: false,
  } as Record<string, boolean>,
  limits: {
    businesses: 1,
    stores: 1,
    products: 30,
    categories: 5,
    staff: 1,
    warehouses: 0,
    customers: -1,
    transactionDays: 30,
    aiEnhancementsPerMonth: 0,
    cataloguesPerMonth: 0,
    quotationsPerMonth: 0,
    documentStorageMB: 0,
  } as Record<string, number>,
  isActive: true,
  isPublic: true,
  sortOrder: 0,
};

export default function PlansPage() {
  const { toast } = useToast();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [catalog, setCatalog] = useState<{ features?: Record<string, any>; limits?: Record<string, any> } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<Plan | null>(null);
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [archiveTarget, setArchiveTarget] = useState<Plan | null>(null);
  const [archiving, setArchiving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.get('/plans');
      setPlans(res.data.data || []);
      if (res.data.catalog) setCatalog(res.data.catalog);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Unable to load plans right now. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async () => {
    if (!editing) return;
    setSaving(true);
    try {
      const payload = {
        code: editing.code,
        name: editing.name,
        description: editing.description || '',
        tagline: editing.tagline || '',
        ctaLabel: editing.ctaLabel || '',
        isHighlighted: Boolean(editing.isHighlighted),
        priceNGN: Number(editing.priceNGN) || 0,
        priceUSD: Number(editing.priceUSD) || 0,
        interval: editing.interval,
        trialDays: Number(editing.trialDays) || 0,
        sortOrder: Number(editing.sortOrder) || 0,
        isActive: Boolean(editing.isActive),
        isPublic: Boolean(editing.isPublic),
        features: editing.features,
        limits: editing.limits,
      };
      if (creating) {
        await adminApi.post('/plans', payload);
        toast('Plan created', 'success');
      } else {
        await adminApi.patch(`/plans/${editing._id}`, payload);
        toast('Plan updated and entitlements synced', 'success');
      }
      setEditing(null);
      setCreating(false);
      await load();
    } catch (err: any) {
      toast(err.response?.data?.message || 'Could not save plan changes. Please check your inputs.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleArchive = async () => {
    if (!archiveTarget) return;
    setArchiving(true);
    try {
      await adminApi.delete(`/plans/${archiveTarget._id}`);
      toast('Plan archived', 'success');
      setArchiveTarget(null);
      await load();
    } catch (err: any) {
      toast(err.response?.data?.message || 'Archive failed', 'error');
    } finally {
      setArchiving(false);
    }
  };

  const updateFeature = (key: string, value: boolean) => {
    if (!editing) return;
    setEditing({
      ...editing,
      features: { ...(editing.features || {}), [key]: value },
    });
  };

  const updateLimit = (key: string, value: number) => {
    if (!editing) return;
    setEditing({
      ...editing,
      limits: { ...(editing.limits || {}), [key]: value },
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Plans</h1>
          <p className="text-sm text-slate-500 mt-1">Configure subscription tiers and features</p>
        </div>
        <button
          className="btn-primary"
          onClick={() => {
            setEditing({ ...DEFAULT_PLAN } as Plan);
            setCreating(true);
          }}
        >
          <Plus size={16} />
          New plan
        </button>
      </div>

      {error && <div className="rounded-lg bg-red-50 border border-red-200 p-4 text-sm text-red-700">{error}</div>}

      {loading ? (
        <div className="card p-12 text-center text-slate-500">Loading…</div>
      ) : plans.length === 0 ? (
        <div className="card p-12 text-center">
          <Layers size={48} className="mx-auto text-slate-300 mb-4" />
          <p className="text-slate-500">No plans yet</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {plans.map((p) => (
            <div key={p._id} className={`card p-6 ${!p.isActive ? 'opacity-60' : ''}`}>
              <div className="flex items-start justify-between mb-4">
                <div>
                  <div className="text-xs font-bold text-indigo-600 uppercase">{p.code}</div>
                  <div className="text-lg font-semibold text-slate-900">{p.name}</div>
                </div>
                {!p.isActive && (
                  <span className="badge bg-slate-100 text-slate-600">Archived</span>
                )}
              </div>

              <div className="text-2xl font-bold text-slate-900 mb-1">
                {p.priceNGN === 0 ? 'Free' : formatCurrency(p.priceNGN, 'NGN')}
                {p.interval === 'YEARLY' && <span className="text-sm text-slate-500">/year</span>}
                {p.interval === 'MONTHLY' && p.priceNGN > 0 && <span className="text-sm text-slate-500">/month</span>}
              </div>

              {p.description && <p className="text-sm text-slate-500 mb-4">{p.description}</p>}

              <div className="space-y-1 text-xs text-slate-600 mb-4">
                <div>Stores: {p.limits?.stores === -1 ? 'unlimited' : p.limits?.stores}</div>
                <div>Products: {p.limits?.products === -1 ? 'unlimited' : p.limits?.products}</div>
                <div>Staff: {p.limits?.staff === -1 ? 'unlimited' : p.limits?.staff}</div>
              </div>

              <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  className="inline-flex items-center justify-center gap-1.5 flex-1 min-h-[40px] px-3 py-2 rounded-[10px] border border-blue-200/80 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold transition-all duration-150"
                  onClick={() => {
                    const existingFeatures =
                      p.features instanceof Map ? Object.fromEntries(p.features) : (p.features || {});
                    const existingLimits =
                      p.limits instanceof Map ? Object.fromEntries(p.limits) : (p.limits || {});
                    setEditing({
                      ...p,
                      features: { ...DEFAULT_PLAN.features, ...existingFeatures },
                      limits: { ...DEFAULT_PLAN.limits, ...existingLimits },
                    });
                    setCreating(false);
                  }}
                >
                  <Edit size={16} />
                  Edit Plan
                </button>
                {p.isActive && (
                  <ActionButton
                    variant="delete"
                    onClick={() => setArchiveTarget(p)}
                    title="Archive Plan"
                  >
                    <Archive size={18} />
                  </ActionButton>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmModal
        open={!!archiveTarget}
        onClose={() => setArchiveTarget(null)}
        onConfirm={handleArchive}
        title="Archive Plan"
        message={`Archive plan "${archiveTarget?.name}"? This cannot be undone if it has active subscriptions.`}
        confirmLabel="Archive"
        loading={archiving}
      />

      {editing && (
        <>
          <div className="fixed inset-0 bg-black/30 z-40" onClick={() => { setEditing(null); setCreating(false); }} />
          <div className="fixed right-0 top-0 h-full w-full max-w-2xl bg-white shadow-2xl z-50 overflow-y-auto">
            <div className="sticky top-0 bg-white p-6 border-b border-slate-200 flex items-center justify-between z-10">
              <h2 className="text-lg font-semibold">{creating ? 'New plan' : `Edit ${editing.name}`}</h2>
              <button onClick={() => { setEditing(null); setCreating(false); }} className="text-slate-400 text-2xl">×</button>
            </div>

            <div className="p-6 space-y-5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Code (immutable)</label>
                  <input
                    className="input"
                    value={editing.code}
                    onChange={(e) => setEditing({ ...editing, code: e.target.value.toUpperCase() })}
                    disabled={!creating}
                  />
                </div>
                <div>
                  <label className="label">Display name</label>
                  <input
                    className="input"
                    value={editing.name}
                    onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="label">Description</label>
                <textarea
                  className="input"
                  rows={2}
                  value={editing.description || ''}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="label">Price (NGN)</label>
                  <input
                    type="number"
                    className="input"
                    value={editing.priceNGN}
                    onChange={(e) => setEditing({ ...editing, priceNGN: Number(e.target.value) })}
                  />
                </div>
                <div>
                  <label className="label">Price (USD)</label>
                  <input
                    type="number"
                    className="input"
                    value={editing.priceUSD}
                    onChange={(e) => setEditing({ ...editing, priceUSD: Number(e.target.value) })}
                  />
                </div>
                <div>
                  <label className="label">Interval</label>
                  <select
                    className="input"
                    value={editing.interval}
                    onChange={(e) => setEditing({ ...editing, interval: e.target.value as any })}
                  >
                    <option value="MONTHLY">Monthly</option>
                    <option value="YEARLY">Yearly</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Trial days</label>
                  <input
                    type="number"
                    className="input"
                    value={editing.trialDays}
                    onChange={(e) => setEditing({ ...editing, trialDays: Number(e.target.value) })}
                  />
                </div>
                <div>
                  <label className="label">Sort order</label>
                  <input
                    type="number"
                    className="input"
                    value={editing.sortOrder ?? 0}
                    onChange={(e) => setEditing({ ...editing, sortOrder: Number(e.target.value) })}
                  />
                </div>
              </div>

              <div>
                <label className="label">Features</label>
                <div className="space-y-2">
                  {Object.entries(editing.features || {}).map(([key, val]) => (
                    <label key={key} className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 px-3 py-2 text-sm cursor-pointer hover:bg-slate-50">
                      <span className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={!!val}
                          onChange={(e) => updateFeature(key, e.target.checked)}
                        />
                        <span className="font-medium text-slate-800">
                          {catalog?.features?.[key]?.label || key.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase())}
                        </span>
                      </span>
                      <span className="font-mono text-[11px] text-slate-400">{key}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="label">Limits (-1 = unlimited)</label>
                <div className="grid grid-cols-2 gap-2.5">
                  {Object.entries(editing.limits || {}).map(([key, val]) => (
                    <div key={key}>
                      <label className="text-xs font-medium text-slate-600 block mb-1">
                        {catalog?.limits?.[key]?.label || key.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase())}
                      </label>
                      <input
                        type="number"
                        className="input"
                        value={val as number}
                        onChange={(e) => updateLimit(key, Number(e.target.value))}
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-6">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={Boolean(editing.isHighlighted)}
                    onChange={(e) => setEditing({ ...editing, isHighlighted: e.target.checked })}
                  />
                  Highlight as recommended
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={editing.isPublic}
                    onChange={(e) => setEditing({ ...editing, isPublic: e.target.checked })}
                  />
                  Publicly visible
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={editing.isActive}
                    onChange={(e) => setEditing({ ...editing, isActive: e.target.checked })}
                  />
                  Active
                </label>
              </div>

              <div className="flex gap-3 pt-4 border-t border-slate-200">
                <button className="btn-secondary flex-1" onClick={() => { setEditing(null); setCreating(false); }}>
                  Cancel
                </button>
                <button className="btn-primary flex-1" onClick={handleSave} disabled={saving}>
                  {saving ? 'Saving…' : 'Save plan'}
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
