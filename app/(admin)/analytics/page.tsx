'use client';
import { useEffect, useState, useCallback } from 'react';
import adminApi from '@/lib/api';
import { formatCurrency } from '@/lib/format';
import { RefreshCw, Building2, CreditCard, DollarSign, Activity, Server } from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';

const COLORS = ['#4f46e5', '#16a34a', '#ea580c', '#dc2626', '#0891b2', '#7c3aed'];

type TabKey = 'overview' | 'subscriptions' | 'revenue' | 'usage' | 'system';

export default function AnalyticsPage() {
  const [tab, setTab] = useState<TabKey>('overview');
  const [overview, setOverview] = useState<any>(null);
  const [subscriptions, setSubscriptions] = useState<any>(null);
  const [revenue, setRevenue] = useState<any>(null);
  const [usage, setUsage] = useState<any>(null);
  const [studioStats, setStudioStats] = useState<any>(null);
  const [system, setSystem] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [ov, sub, rev, usg, sys, ps] = await Promise.all([
        adminApi.get('/analytics/overview'),
        adminApi.get('/analytics/subscriptions'),
        adminApi.get('/analytics/revenue'),
        adminApi.get('/analytics/usage'),
        adminApi.get('/analytics/system'),
        adminApi.get('/analytics/product-studio').catch(() => ({ data: { data: null } })),
      ]);
      setOverview(ov.data.data);
      setSubscriptions(sub.data.data);
      setRevenue(rev.data.data);
      setUsage(usg.data.data);
      setSystem(sys.data.data);
      setStudioStats(ps.data?.data || null);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load platform analytics');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-64 bg-slate-200 rounded animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="card h-28 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card p-6 text-center space-y-3">
        <p className="text-red-600 text-sm">{error}</p>
        <button onClick={load} className="btn-secondary text-xs">
          <RefreshCw size={14} /> Retry
        </button>
      </div>
    );
  }

  const tabs: { key: TabKey; label: string; icon: any }[] = [
    { key: 'overview', label: 'Business Growth', icon: Building2 },
    { key: 'subscriptions', label: 'Subscriptions & Plans', icon: CreditCard },
    { key: 'revenue', label: 'SaaS Revenue', icon: DollarSign },
    { key: 'usage', label: 'Usage & Adoption', icon: Activity },
    { key: 'system', label: 'System Operations', icon: Server },
  ];

  const planPieData = (subscriptions?.plans || []).map((p: any) => ({
    name: p.name,
    value: p.subscriberCount || 0,
  }));

  const featureData = Object.entries(usage?.featureUsageTotals || {}).map(([name, value]) => ({
    name,
    value: Number(value || 0),
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Platform SaaS Intelligence</h1>
          <p className="text-sm text-slate-500 mt-1">
            Platform-wide businesses, subscriptions, MRR/ARR, adoption, and system operations
          </p>
        </div>
        <button onClick={load} className="btn-secondary text-sm">
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                active ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon size={15} />
              {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'overview' && overview && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <KPI label="Total Businesses" value={String(overview.businesses.total)} sub={`${overview.businesses.active} active`} />
            <KPI label="New Businesses (30d)" value={String(overview.businesses.newRegistrations30d)} sub={`Growth: ${overview.businesses.growthRatePercent}%`} />
            <KPI label="Activation Rate" value={`${overview.businesses.activationRatePercent}%`} sub="Completed onboarding" />
            <KPI label="Platform Users & Stores" value={String(overview.users.total)} sub={`${overview.stores.total} stores`} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="card p-6">
              <h2 className="text-lg font-semibold mb-4">Businesses by Industry</h2>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={overview.businesses.byIndustry}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="industry" fontSize={11} />
                  <YAxis fontSize={11} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="card p-6">
              <h2 className="text-lg font-semibold mb-4">Active Plan Distribution</h2>
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie data={planPieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={95} label>
                    {planPieData.map((_: any, i: number) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {tab === 'subscriptions' && subscriptions && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <KPI label="Active Paid" value={String(subscriptions.summary.activeSubscriptions)} sub={`${subscriptions.summary.trialSubscriptions} on trial`} />
            <KPI label="Trial Conversion" value={`${subscriptions.summary.trialToPaidConversionPercent}%`} />
            <KPI label="Churn Rate" value={`${subscriptions.summary.churnRatePercent}%`} sub={`${subscriptions.summary.cancelledSubscriptions + subscriptions.summary.expiredSubscriptions} churned`} />
            <KPI label="Renewals / Purchases" value={String(subscriptions.summary.renewalsCount)} sub={`${subscriptions.summary.purchasesCount} new`} />
          </div>

          <div className="card p-6">
            <h2 className="text-lg font-semibold mb-4">Configured Plan Catalog Performance</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-slate-500">
                    <th className="py-2">Plan</th>
                    <th className="py-2">Interval</th>
                    <th className="py-2 text-right">NGN Price</th>
                    <th className="py-2 text-right">USD Price</th>
                    <th className="py-2 text-right">Subscribers</th>
                    <th className="py-2 text-right">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {subscriptions.plans.map((p: any) => (
                    <tr key={p.code} className="border-b border-slate-100 last:border-0">
                      <td className="py-2.5 font-medium">{p.name} ({p.code})</td>
                      <td className="py-2.5">{p.interval}</td>
                      <td className="py-2.5 text-right">{formatCurrency(p.priceNGN, 'NGN')}</td>
                      <td className="py-2.5 text-right">{formatCurrency(p.priceUSD, 'USD')}</td>
                      <td className="py-2.5 text-right font-semibold">{p.subscriberCount}</td>
                      <td className="py-2.5 text-right">{p.isActive ? 'Active' : 'Archived'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'revenue' && revenue && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <KPI label="MRR (NGN)" value={formatCurrency(revenue.mrr.NGN, 'NGN')} sub={`ARR: ${formatCurrency(revenue.arr.NGN, 'NGN')}`} />
            <KPI label="MRR (USD)" value={formatCurrency(revenue.mrr.USD, 'USD')} sub={`ARR: ${formatCurrency(revenue.arr.USD, 'USD')}`} />
            <KPI label="ARPA (NGN)" value={formatCurrency(revenue.arpaNGN, 'NGN')} sub={`${revenue.payingAccounts} paying`} />
            <KPI label="Payment Issues" value={String(revenue.failuresAndRefunds?.length || 0)} sub="Event types logged" />
          </div>

          <div className="card p-6">
            <h2 className="text-lg font-semibold mb-4">Monthly SaaS Revenue Trend</h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={revenue.revenueTrend}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="period" fontSize={11} />
                <YAxis fontSize={11} />
                <Tooltip />
                <Bar dataKey="revenue" fill="#16a34a" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {tab === 'usage' && usage && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <KPI label="Daily Active Users" value={String(usage.activeUsers.dailyActiveUsers)} />
            <KPI label="Monthly Active Users" value={String(usage.activeUsers.monthlyActiveUsers)} sub={`Stickiness: ${usage.activeUsers.dauMauStickinessPercent}%`} />
            <KPI label="Active Businesses (30d)" value={String(usage.activeBusinesses30d)} />
            <KPI label="Transactions (30d)" value={String(usage.transactionVolume30d)} />
          </div>

          <div className="card p-6">
            <h2 className="text-lg font-semibold mb-4">Feature & Resource Usage Counters</h2>
            {featureData.length === 0 ? (
              <p className="text-sm text-slate-500">No usage counters recorded for this period yet.</p>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={featureData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" fontSize={11} />
                  <YAxis fontSize={11} />
                  <Tooltip />
                  <Bar dataKey="value" fill="#7c3aed" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          {studioStats && (
            <div className="card p-6 space-y-4">
              <h2 className="text-lg font-semibold">AI Product Studio Telemetry</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <KPI label="Studio Jobs (30d)" value={String(studioStats.jobs30d ?? 0)} sub={`Total: ${studioStats.totalJobs ?? 0}`} />
                <KPI label="Enhanced Products" value={String(studioStats.productImageAdoption?.ENHANCED ?? 0)} sub={`Original only: ${studioStats.productImageAdoption?.ORIGINAL ?? 0}`} />
                <KPI label="Est. AI Cost (30d)" value={`$${(studioStats.estimatedCost30dUSD ?? 0).toFixed(2)}`} sub={`Total: $${(studioStats.estimatedTotalCostUSD ?? 0).toFixed(2)}`} />
                <KPI label="Avg Processing Time" value={`${((studioStats.avgProcessingDurationMs ?? 0) / 1000).toFixed(1)}s`} sub={`Failed: ${studioStats.jobsByStatus?.FAILED ?? 0}`} />
              </div>
              {studioStats.styleDistribution?.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-slate-500 uppercase mb-2">Style Usage Distribution</h3>
                  <div className="flex flex-wrap gap-2">
                    {studioStats.styleDistribution.map((s: any) => (
                      <span key={s.style} className="px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold">
                        {s.style}: {s.count}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {tab === 'system' && system && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <KPI label="Server Status" value={system.status} sub={`Uptime: ${Math.floor(system.uptimeSeconds / 60)}m`} />
            <KPI label="Failed Exports (7d)" value={String(system.operationalCounters7d.failedExports)} />
            <KPI label="Failed Schedules" value={String(system.operationalCounters7d.failedScheduledReports)} />
            <KPI label="Payment Failures (7d)" value={String(system.operationalCounters7d.paymentGatewayFailures)} sub={`${system.operationalCounters7d.criticalSecurityEvents} critical events`} />
          </div>

          <div className="card p-6">
            <h2 className="text-lg font-semibold mb-4">Recent Critical Security Events</h2>
            {system.recentCriticalSecurityEvents.length === 0 ? (
              <p className="text-sm text-slate-500">No critical security events recorded in the last 7 days.</p>
            ) : (
              <div className="space-y-2">
                {system.recentCriticalSecurityEvents.map((ev: any) => (
                  <div key={ev._id} className="flex justify-between py-2 border-b border-slate-100 text-sm">
                    <span>{ev.action} — {ev.resourceType}</span>
                    <span className="text-slate-500">{new Date(ev.timestamp).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function KPI({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="card p-5">
      <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">{label}</p>
      <p className="text-2xl font-bold text-slate-900 mt-2">{value}</p>
      {sub && <p className="text-xs text-slate-400 mt-1">{sub}</p>}
    </div>
  );
}
