'use client';
import { useEffect, useState, useCallback } from 'react';
import adminApi from '@/lib/api';
import { CheckCircle, XCircle, RefreshCw, Server, Database, Cpu } from 'lucide-react';

interface Health {
  status: string;
  uptime: number;
  timestamp: string;
  memory: { heapUsed: number; heapTotal: number; rss: number; unit: string };
  services: { mongodb: string; redis: string };
}

function formatUptime(seconds: number) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  return `${h}h ${m}m ${s}s`;
}

export default function HealthPage() {
  const [health, setHealth] = useState<Health | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.get('/health');
      setHealth(res.data.data);
      setLastRefresh(new Date());
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load health data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const interval = setInterval(load, 30000);
    return () => clearInterval(interval);
  }, [load]);

  const StatusBadge = ({ status }: { status: string }) => {
    const ok = status === 'connected' || status === 'healthy';
    return (
      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${ok ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
        {ok ? <CheckCircle size={12} /> : <XCircle size={12} />}
        {status}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">System Health</h1>
          <p className="text-sm text-slate-500 mt-1">
            {lastRefresh ? `Last updated: ${lastRefresh.toLocaleTimeString()} · Auto-refreshes every 30s` : 'Loading…'}
          </p>
        </div>
        <button onClick={load} disabled={loading} className="btn-ghost text-sm">
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      {error && <div className="rounded-lg bg-red-50 border border-red-200 p-4 text-sm text-red-700">{error}</div>}

      {health && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="card p-5">
            <div className="flex items-center gap-3 mb-3">
              <div className="p-2 bg-indigo-50 rounded-lg"><Server size={20} className="text-indigo-600" /></div>
              <span className="font-medium text-slate-700">API Server</span>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-sm items-center"><span className="text-slate-500">Status</span><StatusBadge status={health.status} /></div>
              <div className="flex justify-between text-sm"><span className="text-slate-500">Uptime</span><span className="font-medium">{formatUptime(health.uptime)}</span></div>
            </div>
          </div>

          <div className="card p-5">
            <div className="flex items-center gap-3 mb-3">
              <div className="p-2 bg-green-50 rounded-lg"><Database size={20} className="text-green-600" /></div>
              <span className="font-medium text-slate-700">Services</span>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-sm items-center"><span className="text-slate-500">MongoDB</span><StatusBadge status={health.services.mongodb} /></div>
              <div className="flex justify-between text-sm items-center"><span className="text-slate-500">Redis</span><StatusBadge status={health.services.redis} /></div>
            </div>
          </div>

          <div className="card p-5">
            <div className="flex items-center gap-3 mb-3">
              <div className="p-2 bg-purple-50 rounded-lg"><Cpu size={20} className="text-purple-600" /></div>
              <span className="font-medium text-slate-700">Memory</span>
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-sm"><span className="text-slate-500">Heap Used</span><span className="font-medium">{health.memory.heapUsed} MB</span></div>
              <div className="flex justify-between text-sm"><span className="text-slate-500">Heap Total</span><span className="font-medium">{health.memory.heapTotal} MB</span></div>
              <div className="flex justify-between text-sm"><span className="text-slate-500">RSS</span><span className="font-medium">{health.memory.rss} MB</span></div>
              <div className="mt-2 w-full bg-slate-100 rounded-full h-2">
                <div className="bg-purple-500 h-2 rounded-full" style={{ width: `${Math.min(100, Math.round((health.memory.heapUsed / Math.max(1, health.memory.heapTotal)) * 100))}%` }} />
              </div>
              <p className="text-xs text-slate-400 text-right">
                {Math.round((health.memory.heapUsed / Math.max(1, health.memory.heapTotal)) * 100)}% used
              </p>
            </div>
          </div>
        </div>
      )}

      {!health && !loading && !error && (
        <div className="card p-8 text-center text-slate-400">No health data available</div>
      )}
    </div>
  );
}
