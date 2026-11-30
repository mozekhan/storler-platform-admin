'use client';
import { useEffect, useState, useCallback } from 'react';
import adminApi from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import { Pagination } from '@/components/Pagination';
import { Modal } from '@/components/Modal';
import { FileText, Search, Eye } from 'lucide-react';

export default function AdminAuditPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [severityFilter, setSeverityFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [selectedLog, setSelectedLog] = useState<any | null>(null);

  const load = useCallback(async (p = 1) => {
    setLoading(true);
    setError('');
    try {
      const params: any = { page: p, limit: 25 };
      if (search) params.search = search;
      if (actionFilter) params.action = actionFilter;
      if (severityFilter) params.severity = severityFilter;
      const res = await adminApi.get('/audit-logs', { params });
      setLogs(res.data.data.logs || []);
      setPages(res.data.data.pages || 1);
      setPage(p);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load audit logs');
    } finally {
      setLoading(false);
    }
  }, [search, actionFilter, severityFilter]);

  useEffect(() => {
    const t = setTimeout(() => load(1), 300);
    return () => clearTimeout(t);
  }, [load]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Platform Audit Log</h1>
        <p className="text-sm text-slate-500 mt-1">Every action taken by platform administrators</p>
      </div>

      <div className="card p-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="input pl-9" placeholder="Search action or resource…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="input w-auto" value={actionFilter} onChange={(e) => setActionFilter(e.target.value)}>
          <option value="">All actions</option>
          <option value="LOGIN">Login</option>
          <option value="CREATE">Create</option>
          <option value="UPDATE">Update</option>
          <option value="DELETE">Delete</option>
          <option value="SUBSCRIPTION_CANCELLED">Subscription Cancelled</option>
        </select>
        <select className="input w-auto" value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)}>
          <option value="">All severities</option>
          <option value="INFO">Info</option>
          <option value="WARNING">Warning</option>
          <option value="CRITICAL">Critical</option>
        </select>
      </div>

      {error && <div className="rounded-lg bg-red-50 border border-red-200 p-4 text-sm text-red-700">{error}</div>}

      <div className="card overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-500">Loading…</div>
        ) : logs.length === 0 ? (
          <div className="p-12 text-center">
            <FileText size={48} className="mx-auto text-slate-300 mb-4" />
            <p className="text-slate-500">No audit logs found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="table-header">Timestamp</th>
                  <th className="table-header">Action</th>
                  <th className="table-header">Resource</th>
                  <th className="table-header">Actor</th>
                  <th className="table-header">IP</th>
                  <th className="table-header">Severity</th>
                  <th className="table-header"></th>
                </tr>
              </thead>
              <tbody>
                {logs.map((l) => (
                  <tr key={l._id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50">
                    <td className="table-cell text-slate-500 whitespace-nowrap">{formatDateTime(l.timestamp || l.createdAt)}</td>
                    <td className="table-cell font-medium">{l.action}</td>
                    <td className="table-cell text-slate-500">{l.resourceType}</td>
                    <td className="table-cell">
                      <div className="text-xs">
                        <div className="font-medium">{l.actorRole}</div>
                        <div className="text-slate-400 font-mono text-[10px]">{String(l.actorId).slice(-8)}</div>
                      </div>
                    </td>
                    <td className="table-cell text-slate-500 font-mono text-xs">
                      {l.details?.metadata?.ipAddress || '—'}
                    </td>
                    <td className="table-cell">
                      <span className={`badge ${
                        l.severity === 'CRITICAL' ? 'bg-red-100 text-red-700'
                        : l.severity === 'WARNING' ? 'bg-amber-100 text-amber-700'
                        : 'bg-slate-100 text-slate-700'
                      }`}>
                        {l.severity}
                      </span>
                    </td>
                    <td className="table-cell">
                      <button onClick={() => setSelectedLog(l)} className="p-1.5 rounded hover:bg-slate-100 text-slate-500" title="Inspect details">
                        <Eye size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={page} pages={pages} onPage={(p) => load(p)} />
      </div>

      <Modal open={!!selectedLog} onClose={() => setSelectedLog(null)} title="Audit Log Details" size="md">
        {selectedLog && (
          <div className="space-y-3 text-sm">
            <div><span className="text-slate-500">Action:</span> <span className="font-medium">{selectedLog.action}</span></div>
            <div><span className="text-slate-500">Resource:</span> <span className="font-medium">{selectedLog.resourceType} ({selectedLog.resourceId})</span></div>
            <div><span className="text-slate-500">Actor:</span> <span className="font-medium">{selectedLog.actorRole} ({selectedLog.actorId})</span></div>
            <div><span className="text-slate-500">Timestamp:</span> <span className="font-medium">{formatDateTime(selectedLog.timestamp || selectedLog.createdAt)}</span></div>
            <div>
              <span className="text-slate-500 block mb-1">Details:</span>
              <pre className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs overflow-x-auto">
                {JSON.stringify(selectedLog.details || {}, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
