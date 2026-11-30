'use client';
import { useEffect, useState, useCallback } from 'react';
import adminApi from '@/lib/api';
import { formatCurrency } from '@/lib/format';
import { RefreshCw } from 'lucide-react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';

const COLORS = ['#4f46e5', '#16a34a', '#ea580c', '#dc2626', '#0891b2', '#7c3aed'];

export default function AnalyticsPage() {
  const [analytics, setAnalytics] = useState<any>(null);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [a, s] = await Promise.all([
        adminApi.get('/analytics'),
        adminApi.get('/stats'),
      ]);
      setAnalytics(a.data.data);
      setStats(s.data.data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load analytics');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <div className="text-slate-500">Loading analytics…</div>;
  if (error || !analytics || !stats) {
    return (
      <div className="card p-6 text-center space-y-3">
        <p className="text-red-600 text-sm">{error || 'Failed to load analytics'}</p>
        <button onClick={load} className="btn-secondary text-xs">
          <RefreshCw size={14} /> Retry
        </button>
      </div>
    );
  }

  const growthData = (analytics.subGrowth || []).map((p: any) => ({
    month: `${p._id.year}-${String(p._id.month).padStart(2, '0')}`,
    newSubs: p.newSubs,
  }));

  const revenueData = (analytics.revenueTrend || []).map((p: any) => ({
    month: `${p._id.year}-${String(p._id.month).padStart(2, '0')}`,
    revenue: p.revenue,
  }));

  const planDistData = (analytics.planDistribution || []).map((p: any) => ({
    name: p._id,
    value: p.count,
  }));

  const byStatus = stats.subscriptions?.byStatus || {};

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Platform Analytics</h1>
        <p className="text-sm text-slate-500 mt-1">Subscription growth, revenue trends, churn</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPI label="MRR" value={formatCurrency(stats.revenue?.mrr, 'NGN')} />
        <KPI label="ARR" value={formatCurrency(stats.revenue?.arr, 'NGN')} />
        <KPI label="Active Subs" value={((byStatus.ACTIVE || 0) + (byStatus.TRIAL || 0)).toLocaleString()} />
        <KPI label="Churned (Expired + Cancelled)" value={((byStatus.EXPIRED || 0) + (byStatus.CANCELLED || 0)).toLocaleString()} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card p-6">
          <h2 className="text-lg font-semibold mb-4">Subscription Growth</h2>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={growthData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" fontSize={11} />
              <YAxis fontSize={11} />
              <Tooltip />
              <Line type="monotone" dataKey="newSubs" stroke="#4f46e5" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="card p-6">
          <h2 className="text-lg font-semibold mb-4">Revenue Trend</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={revenueData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" fontSize={11} />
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
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie data={planDistData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label>
                {planDistData.map((_: any, i: number) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="card p-6">
          <h2 className="text-lg font-semibold mb-4">Status Breakdown</h2>
          <div className="space-y-3">
            {Object.entries(byStatus).map(([k, v]: [string, any]) => (
              <div key={k} className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0">
                <span className="text-sm font-medium text-slate-700">{k}</span>
                <span className="text-sm text-slate-600">{v}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function KPI({ label, value }: { label: string; value: string }) {
  return (
    <div className="card p-5">
      <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">{label}</p>
      <p className="text-2xl font-bold text-slate-900 mt-2">{value}</p>
    </div>
  );
}
