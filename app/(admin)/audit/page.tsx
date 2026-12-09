'use client';
import { useEffect, useState, useCallback } from 'react';
import adminApi from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import { Pagination } from '@/components/Pagination';
import { Modal } from '@/components/Modal';
import { ActionButton } from '@/components/ActionButton';
import {
  FileText,
  Search,
  Eye,
  ShieldAlert,
  AlertTriangle,
  Activity,
  Building2,
  RefreshCw,
} from 'lucide-react';

const ACTION_VERBS: Record<string, string> = {
  CREATE: 'created',
  UPDATE: 'updated',
  DELETE: 'deleted',
  LOGIN: 'signed in',
  LOGOUT: 'signed out',
  APPROVE: 'approved',
  REJECT: 'rejected',
  PRINT: 'printed',
  SCAN: 'scanned',
  RELEASE: 'released',
  PAYMENT: 'processed payment for',
  REFUND: 'refunded',
  SUBSCRIPTION_CANCELLED: 'cancelled subscription for',
};

function humanizeKey(key: string) {
  return String(key || '')
    .replace(/([A-Z])/g, ' $1')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^./, (c) => c.toUpperCase());
}

function humanizeValue(val: any): string {
  if (val === null || val === undefined || val === '') return 'None';
  if (typeof val === 'boolean') return val ? 'Yes' : 'No';
  if (typeof val === 'number') return val.toLocaleString();
  if (typeof val === 'string') {
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(val)) return formatDateTime(val);
    return val;
  }
  if (Array.isArray(val)) {
    return val.length === 0 ? 'None' : val.map(humanizeValue).join(', ');
  }
  if (typeof val === 'object') {
    return (
      Object.entries(val)
        .filter(([, v]) => v !== undefined && v !== null && v !== '')
        .map(([k, v]) => `${humanizeKey(k)}: ${humanizeValue(v)}`)
        .join(' • ') || 'None'
    );
  }
  return String(val);
}

function humanizeSummary(log: any) {
  const actor = log.actorName || log.actorRole || 'System';
  const verb = ACTION_VERBS[log.action] || String(log.action || 'acted on').toLowerCase();
  const resource = humanizeKey(log.resourceType || 'record');
  if (log.action === 'LOGIN' || log.action === 'LOGOUT') return `${actor} ${verb}`;
  const sub = log.details?.metadata?.action ? ` (${humanizeKey(log.details.metadata.action)})` : '';
  return `${actor} ${verb} ${resource}${sub}`;
}

export default function AdminAuditPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [summary, setSummary] = useState({
    total: 0,
    criticalCount: 0,
    warningCount: 0,
    platformCount: 0,
    businessCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [scope, setScope] = useState<'all' | 'platform' | 'business'>('all');
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [resourceFilter, setResourceFilter] = useState('');
  const [severityFilter, setSeverityFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [selectedLog, setSelectedLog] = useState<any | null>(null);
  const [showRawJson, setShowRawJson] = useState(false);

  const load = useCallback(
    async (p = 1) => {
      setLoading(true);
      setError('');
      try {
        const params: any = { page: p, limit: 25, scope };
        if (search) params.search = search;
        if (actionFilter) params.action = actionFilter;
        if (resourceFilter) params.resourceType = resourceFilter;
        if (severityFilter) params.severity = severityFilter;
        if (startDate) params.startDate = startDate;
        if (endDate) params.endDate = endDate;

        const res = await adminApi.get('/audit-logs', { params });
        const data = res.data?.data || {};
        setLogs(data.logs || []);
        if (data.summary) setSummary(data.summary);
        setPages(data.pagination?.pages || 1);
        setPage(p);
      } catch (err: any) {
        setError(err.response?.data?.message || 'Failed to load platform audit logs');
      } finally {
        setLoading(false);
      }
    },
    [scope, search, actionFilter, resourceFilter, severityFilter, startDate, endDate],
  );

  useEffect(() => {
    const t = setTimeout(() => load(1), 250);
    return () => clearTimeout(t);
  }, [load]);

  const renderHumanRows = (obj: Record<string, any> | undefined) => {
    if (!obj || typeof obj !== 'object') return null;
    const entries = Object.entries(obj).filter(
      ([k, v]) =>
        v !== undefined &&
        v !== null &&
        v !== '' &&
        !['_id', '__v', 'password', 'refreshToken'].includes(k),
    );
    if (entries.length === 0) return null;
    return (
      <div className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-slate-50/60">
        {entries.map(([k, v]) => (
          <div key={k} className="flex items-start justify-between gap-4 px-3 py-2 text-xs">
            <span className="font-semibold text-slate-500 shrink-0">{humanizeKey(k)}</span>
            <span className="text-slate-800 text-right break-words">{humanizeValue(v)}</span>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Platform Audit Logs</h1>
          <p className="text-sm text-slate-500 mt-1">
            Monitor every platform admin action and tenant business activity in real time
          </p>
        </div>
        <button
          type="button"
          onClick={() => load(page)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card p-4 flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-500 font-medium">Total Events</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{summary.total.toLocaleString()}</div>
          </div>
          <div className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600"><Activity size={20} /></div>
        </div>
        <div className="card p-4 flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-500 font-medium">Platform Admin</div>
            <div className="text-2xl font-bold text-indigo-700 mt-1">{summary.platformCount.toLocaleString()}</div>
          </div>
          <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600"><Building2 size={20} /></div>
        </div>
        <div className="card p-4 flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-500 font-medium">Warnings</div>
            <div className="text-2xl font-bold text-amber-600 mt-1">{summary.warningCount.toLocaleString()}</div>
          </div>
          <div className="rounded-xl bg-amber-50 p-2.5 text-amber-600"><AlertTriangle size={20} /></div>
        </div>
        <div className="card p-4 flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-500 font-medium">Critical</div>
            <div className="text-2xl font-bold text-red-600 mt-1">{summary.criticalCount.toLocaleString()}</div>
          </div>
          <div className="rounded-xl bg-red-50 p-2.5 text-red-600"><ShieldAlert size={20} /></div>
        </div>
      </div>

      {/* Scope Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        {[
          { key: 'all', label: `All Activity (${summary.total})` },
          { key: 'platform', label: `Platform Admins (${summary.platformCount})` },
          { key: 'business', label: `Business Tenants (${summary.businessCount})` },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setScope(tab.key as any)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
              scope === tab.key
                ? 'bg-indigo-600 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="relative sm:col-span-2">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            className="input pl-9"
            placeholder="Search action, resource, IP, reason…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select className="input" value={actionFilter} onChange={(e) => setActionFilter(e.target.value)}>
          <option value="">All actions</option>
          <option value="LOGIN">Login</option>
          <option value="CREATE">Create</option>
          <option value="UPDATE">Update</option>
          <option value="DELETE">Delete</option>
          <option value="APPROVE">Approve</option>
          <option value="RELEASE">Release</option>
          <option value="PAYMENT">Payment</option>
          <option value="REFUND">Refund</option>
          <option value="SUBSCRIPTION_CANCELLED">Subscription Cancelled</option>
        </select>
        <select className="input" value={resourceFilter} onChange={(e) => setResourceFilter(e.target.value)}>
          <option value="">All resources</option>
          <option value="User">User</option>
          <option value="Business">Business</option>
          <option value="Store">Store</option>
          <option value="Product">Product</option>
          <option value="Inventory">Inventory</option>
          <option value="Transaction">Transaction</option>
          <option value="Payment">Payment</option>
          <option value="Plan">Plan</option>
          <option value="EmailCampaign">Email Campaign</option>
        </select>
        <select className="input" value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)}>
          <option value="">All severities</option>
          <option value="INFO">Info</option>
          <option value="WARNING">Warning</option>
          <option value="CRITICAL">Critical</option>
        </select>
        <div className="flex gap-2">
          <input
            type="date"
            className="input text-xs"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            title="Start date"
          />
          <input
            type="date"
            className="input text-xs"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            title="End date"
          />
        </div>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 p-4 text-sm text-red-700">{error}</div>
      )}

      {/* Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-500">Loading platform activity…</div>
        ) : logs.length === 0 ? (
          <div className="p-12 text-center">
            <FileText size={48} className="mx-auto text-slate-300 mb-4" />
            <p className="text-slate-500">No audit logs found matching your filters</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="table-header">Timestamp</th>
                  <th className="table-header">Activity Summary</th>
                  <th className="table-header">Scope / Business</th>
                  <th className="table-header">Actor</th>
                  <th className="table-header">IP</th>
                  <th className="table-header">Severity</th>
                  <th className="table-header text-right">Inspect</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((l) => (
                  <tr key={l._id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50">
                    <td className="table-cell text-slate-500 whitespace-nowrap text-xs">
                      {formatDateTime(l.timestamp || l.createdAt)}
                    </td>
                    <td className="table-cell">
                      <div className="font-medium text-slate-900 text-xs sm:text-sm">
                        {humanizeSummary(l)}
                      </div>
                      {l.details?.metadata?.reason && (
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          Reason: {l.details.metadata.reason}
                        </div>
                      )}
                    </td>
                    <td className="table-cell text-xs">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          l.scope === 'platform'
                            ? 'bg-indigo-100 text-indigo-700'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {l.scope === 'platform' ? 'Platform' : 'Tenant'}
                      </span>
                      {l.businessName && (
                        <div className="text-slate-600 mt-0.5 truncate max-w-[160px]">
                          {l.businessName}
                          {l.storeName ? ` · ${l.storeName}` : ''}
                        </div>
                      )}
                    </td>
                    <td className="table-cell">
                      <div className="text-xs">
                        <div className="font-semibold text-slate-800">{l.actorName || 'System'}</div>
                        <div className="text-slate-400 text-[11px]">
                          {humanizeKey(l.actorRole || '')}
                          {l.actorEmail ? ` · ${l.actorEmail}` : ''}
                        </div>
                      </div>
                    </td>
                    <td className="table-cell text-slate-500 font-mono text-xs">
                      {l.details?.metadata?.ipAddress || '—'}
                    </td>
                    <td className="table-cell">
                      <span
                        className={`badge ${
                          l.severity === 'CRITICAL'
                            ? 'bg-red-100 text-red-700'
                            : l.severity === 'WARNING'
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {l.severity || 'INFO'}
                      </span>
                    </td>
                    <td className="table-cell text-right whitespace-nowrap">
                      <ActionButton
                        variant="view"
                        onClick={() => {
                          setShowRawJson(false);
                          setSelectedLog(l);
                        }}
                        title="Inspect Audit Event"
                      >
                        <Eye size={18} />
                      </ActionButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={page} pages={pages} onPage={(p) => load(p)} />
      </div>

      {/* Humanized Audit Detail Modal */}
      <Modal open={!!selectedLog} onClose={() => setSelectedLog(null)} title="Audit Event Details" size="md">
        {selectedLog && (
          <div className="space-y-4 text-sm max-h-[75vh] overflow-y-auto pr-1">
            <div className="rounded-xl bg-indigo-50/70 border border-indigo-100 p-3.5">
              <div className="font-bold text-slate-900">{humanizeSummary(selectedLog)}</div>
              <div className="text-xs text-slate-500 mt-1">
                {formatDateTime(selectedLog.timestamp || selectedLog.createdAt)} ·{' '}
                {selectedLog.scope === 'platform' ? 'Platform Admin Scope' : 'Business Tenant Scope'}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-lg border border-slate-200 p-2.5">
                <div className="text-slate-400">Actor</div>
                <div className="font-semibold text-slate-800 mt-0.5">{selectedLog.actorName || 'System'}</div>
                <div className="text-slate-500">{humanizeKey(selectedLog.actorRole || '')}</div>
              </div>
              <div className="rounded-lg border border-slate-200 p-2.5">
                <div className="text-slate-400">Resource</div>
                <div className="font-semibold text-slate-800 mt-0.5">{humanizeKey(selectedLog.resourceType)}</div>
                <div className="text-slate-500 font-mono truncate">{selectedLog.resourceId || '—'}</div>
              </div>
              {selectedLog.businessName && (
                <div className="rounded-lg border border-slate-200 p-2.5 col-span-2">
                  <div className="text-slate-400">Business / Store</div>
                  <div className="font-semibold text-slate-800 mt-0.5">
                    {selectedLog.businessName}
                    {selectedLog.storeName ? ` • ${selectedLog.storeName}` : ''}
                  </div>
                </div>
              )}
            </div>

            {selectedLog.details?.before && Object.keys(selectedLog.details.before).length > 0 && (
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Previous Values
                </div>
                {renderHumanRows(selectedLog.details.before)}
              </div>
            )}

            {selectedLog.details?.after && Object.keys(selectedLog.details.after).length > 0 && (
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Updated Values
                </div>
                {renderHumanRows(selectedLog.details.after)}
              </div>
            )}

            {selectedLog.details?.metadata && Object.keys(selectedLog.details.metadata).length > 0 && (
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Context & Metadata
                </div>
                {renderHumanRows(selectedLog.details.metadata)}
              </div>
            )}

            <div className="pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowRawJson((v) => !v)}
                className="text-xs font-semibold text-indigo-600 hover:underline"
              >
                {showRawJson ? 'Hide Technical Payload' : 'Show Technical Payload (JSON)'}
              </button>
              {showRawJson && (
                <pre className="mt-2 bg-slate-900 text-slate-100 rounded-lg p-3 text-[11px] overflow-x-auto">
                  {JSON.stringify(selectedLog.details || {}, null, 2)}
                </pre>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
