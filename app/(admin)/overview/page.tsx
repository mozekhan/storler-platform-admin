'use client';
import { useEffect, useState, useCallback } from 'react';
import adminApi from '@/lib/api';
import { formatCurrency } from '@/lib/format';
import { Users, Building2, CreditCard, DollarSign, RefreshCw } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface Stats {
  users: { total: number; active: number };
  businesses: { total: number; active: number };
  subscriptions: { byStatus: Record<string, number>; byPlan: Record<string, number> };
  revenue: { mrr: number; arr: number };
}

interface Analytics {
  subGrowth: Array<{ _id: { year: number; month: number }; newSubs: number }>;
  revenueTrend: Array<{ _id: { year: number; month: number }; revenue: number }>;
  planDistribution: Array<{ _id: string; count: number }>;
}

export default function AdminOverviewPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [s, a] = await Promise.all([
        adminApi.get('/stats'),
        adminApi.get('/analytics'),
      ]);
      setStats(s.data.data);
      setAnalytics(a.data.data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load platform stats');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <div className="text-slate-500">Loading platform data…</div>;
  if (error || !stats) {
    return (
      <div className="card p-6 text-center space-y-3">
        <p className="text-red-600 text-sm">{error || 'Failed to load stats'}</p>
        <button onClick={load} className="btn-secondary text-xs">
          <RefreshCw size={14} /> Retry
        </button>
      </div>
    );
  }

  const activeSubs = (stats.subscriptions.byStatus.ACTIVE || 0) + (stats.subscriptions.byStatus.TRIAL || 0);
  const totalSubs = Object.values(stats.subscriptions.byStatus).reduce((a, b) => a + b, 0);

  const chartData = analytics?.subGrowth.map((p) => ({
    date: `${p._id.year}-${String(p._id.month).padStart(2, '0')}`,
    newSubs: p.newSubs,
  })) || [];

  const revenueData = analytics?.revenueTrend.map((p) => ({
    date: `${p._id.year}-${String(p._id.month).padStart(2, '0')}`,
    revenue: p.revenue,
  })) || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Platform Overview</h1>
        <p className="text-sm text-slate-500 mt-1">Real-time platform metrics</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard icon={Users} label="Total Users" value={stats.users.total.toLocaleString()} sub={`${stats.users.active} active`} />
        <KpiCard icon={Building2} label="Businesses" value={stats.businesses.total.toLocaleString()} sub={`${stats.businesses.active} active`} />
        <KpiCard icon={CreditCard} label="Active Subs" value={activeSubs.toLocaleString()} sub={`${totalSubs} total`} />
        <KpiCard icon={DollarSign} label="MRR" value={formatCurrency(stats.revenue.mrr, 'NGN')} sub={`ARR: ${formatCurrency(stats.revenue.arr, 'NGN')}`} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card p-6">
          <h2 className="text-lg font-semibold mb-4">Subscription Growth</h2>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" fontSize={11} />
              <YAxis fontSize={11} />
              <Tooltip />
              <Bar dataKey="newSubs" fill="#4f46e5" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card p-6">
          <h2 className="text-lg font-semibold mb-4">Revenue Trend</h2>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={revenueData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" fontSize={11} />
              <YAxis fontSize={11} />
              <Tooltip formatter={(v) => formatCurrency(Number(v), 'NGN')} />
              <Bar dataKey="revenue" fill="#16a34a" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card p-6">
          <h2 className="text-lg font-semibold mb-4">Plan Distribution</h2>
          <div className="space-y-2">
            {analytics?.planDistribution.map((p) => (
              <div key={p._id} className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0">
                <span className="text-sm font-medium text-slate-700">{p._id}</span>
                <span className="text-sm text-slate-600">{p.count} businesses</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-6">
          <h2 className="text-lg font-semibold mb-4">Subscription Status</h2>
          <div className="space-y-2">
            {Object.entries(stats.subscriptions.byStatus).map(([status, count]) => (
              <div key={status} className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0">
                <span className="text-sm font-medium text-slate-700">{status}</span>
                <span className="text-sm text-slate-600">{count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function KpiCard({ icon: Icon, label, value, sub }: any) {
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">{label}</p>
          <p className="text-2xl font-bold text-slate-900 mt-2">{value}</p>
          {sub && <p className="text-xs text-slate-400 mt-1">{sub}</p>}
        </div>
        <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
          <Icon size={20} />
        </div>
      </div>
    </div>
  );
}
