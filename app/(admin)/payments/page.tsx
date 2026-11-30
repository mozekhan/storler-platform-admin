'use client';
import { useEffect, useState, useCallback } from 'react';
import adminApi from '@/lib/api';
import { formatCurrency, formatDateTime } from '@/lib/format';
import { Pagination } from '@/components/Pagination';
import { Download } from 'lucide-react';

interface Payment {
  _id: string;
  eventType: string;
  amount?: number;
  currency?: string;
  provider: string;
  providerEventId: string;
  businessId?: { name: string };
  createdAt: string;
}

export default function PaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [provider, setProvider] = useState('');
  const [eventType, setEventType] = useState('');

  const load = useCallback(async (p = 1) => {
    setLoading(true);
    setError('');
    try {
      const params: Record<string, string> = { page: String(p), limit: '20' };
      if (provider) params.provider = provider;
      if (eventType) params.eventType = eventType;
      const res = await adminApi.get('/payments', { params });
      setPayments(res.data.data.payments || []);
      setPages(res.data.data.pages || 1);
      setPage(p);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load payments');
    } finally {
      setLoading(false);
    }
  }, [provider, eventType]);

  useEffect(() => {
    load(1);
  }, [load]);

  const handleExport = () => {
    const rows = [['Date', 'Business', 'Event', 'Provider', 'Amount', 'Currency', 'Event ID']];
    payments.forEach((p) =>
      rows.push([
        new Date(p.createdAt).toISOString(),
        `"${(p.businessId?.name || '-').replace(/"/g, '""')}"`,
        p.eventType,
        p.provider,
        String(p.amount ?? 0),
        p.currency || 'NGN',
        p.providerEventId || '-',
      ]),
    );
    const csv = rows.map((r) => r.join(',')).join('\n');
    const a = document.createElement('a');
    a.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv);
    a.download = 'subscription-payments.csv';
    a.click();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Payments</h1>
          <p className="text-sm text-slate-500 mt-1">Subscription transaction ledger</p>
        </div>
        <button onClick={handleExport} disabled={payments.length === 0} className="btn-ghost text-sm">
          <Download size={16} /> Export CSV
        </button>
      </div>

      <div className="card p-4 flex gap-3 flex-wrap">
        <select value={provider} onChange={(e) => { setProvider(e.target.value); setPage(1); }} className="input w-auto text-sm">
          <option value="">All Providers</option>
          <option value="PAYSTACK">Paystack</option>
          <option value="STRIPE">Stripe</option>
          <option value="GOOGLE_PLAY">Google Play</option>
          <option value="APP_STORE">App Store</option>
          <option value="MANUAL">Manual</option>
        </select>
        <select value={eventType} onChange={(e) => { setEventType(e.target.value); setPage(1); }} className="input w-auto text-sm">
          <option value="">All Events</option>
          <option value="PURCHASE">Purchase</option>
          <option value="RENEWAL">Renewal</option>
          <option value="CANCELLATION">Cancellation</option>
          <option value="REFUND">Refund</option>
          <option value="MANUAL_GRANT">Manual Grant</option>
          <option value="MANUAL_EXTEND">Manual Extend</option>
        </select>
      </div>

      {error && <div className="rounded-lg bg-red-50 border border-red-200 p-4 text-sm text-red-700">{error}</div>}

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                {['Date', 'Business', 'Event', 'Provider', 'Amount', 'Provider Event ID'].map((h) => (
                  <th key={h} className="table-header">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-400">Loading…</td></tr>
              ) : payments.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-400">No payments found</td></tr>
              ) : (
                payments.map((p) => (
                  <tr key={p._id} className="hover:bg-slate-50">
                    <td className="table-cell text-slate-600 whitespace-nowrap">{formatDateTime(p.createdAt)}</td>
                    <td className="table-cell font-medium text-slate-900">{p.businessId?.name || <span className="text-slate-400">—</span>}</td>
                    <td className="table-cell">
                      <span className="badge bg-indigo-50 text-indigo-700">{p.eventType}</span>
                    </td>
                    <td className="table-cell text-slate-600">{p.provider}</td>
                    <td className="table-cell font-medium">
                      {p.amount !== undefined && p.amount !== null ? formatCurrency(p.amount, p.currency || 'NGN') : '—'}
                    </td>
                    <td className="table-cell text-slate-500 font-mono text-xs">{p.providerEventId || '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination page={page} pages={pages} onPage={(p) => load(p)} />
      </div>
    </div>
  );
}
