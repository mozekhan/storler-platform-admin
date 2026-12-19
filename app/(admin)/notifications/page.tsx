'use client';

import { useEffect, useState, useCallback } from 'react';
import { appConfirm, appPrompt } from '@/lib/dialogStore';
import adminApi from '@/lib/api';
import { formatDate } from '@/lib/format';
import { ActionButton, ActionButtonGroup } from '@/components/ActionButton';
import {
  Bell,
  Send,
  BarChart3,
  Mail,
  Settings,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Save,
  Plus,
  Trash2,
} from 'lucide-react';

type Tab = 'analytics' | 'comms' | 'deliveries' | 'settings';

export default function PlatformNotificationsPage() {
  const [tab, setTab] = useState<Tab>('analytics');
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const [analytics, setAnalytics] = useState<any>(null);
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [deliveryStatus, setDeliveryStatus] = useState('');
  const [deliverySearch, setDeliverySearch] = useState('');
  const [settings, setSettings] = useState<any>(null);

  // Campaign composer state
  const [comp, setComp] = useState({
    campaignType: 'ANNOUNCEMENT',
    subject: '',
    headline: '',
    bodyHtml: '',
    ctaLabel: '',
    ctaUrl: '',
    channels: ['EMAIL', 'IN_APP'],
    audienceType: 'ALL_USERS',
    plans: [] as string[],
    customEmails: '',
    requiresAcknowledgement: false,
    scheduledAt: '',
  });
  const [previewCount, setPreviewCount] = useState<number | null>(null);
  const [sending, setSending] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [anRes, cRes, dRes, sRes] = await Promise.all([
        adminApi.get('/notifications/analytics'),
        adminApi.get('/notifications/campaigns', { params: { limit: 20 } }),
        adminApi.get('/notifications/deliveries', {
          params: { status: deliveryStatus || undefined, search: deliverySearch || undefined, limit: 30 },
        }),
        adminApi.get('/notifications/settings'),
      ]);
      setAnalytics(anRes.data.data);
      setCampaigns(cRes.data.data?.campaigns || []);
      setDeliveries(dRes.data.data?.deliveries || []);
      setSettings(sRes.data.data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load notification data');
    } finally {
      setLoading(false);
    }
  }, [deliveryStatus, deliverySearch]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const buildAudienceRules = () => ({
    audienceType: comp.audienceType,
    plans: comp.plans,
    customEmails: comp.customEmails
      .split(/[\n,]+/)
      .map((e) => e.trim())
      .filter(Boolean),
  });

  const handlePreviewAudience = async () => {
    try {
      const res = await adminApi.post('/notifications/campaigns/preview-audience', {
        audienceRules: buildAudienceRules(),
      });
      setPreviewCount(res.data.data?.totalRecipients ?? 0);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Preview failed');
    }
  };

  const handleSendTest = async () => {
    try {
      const res = await adminApi.post('/notifications/campaigns/test-email', {
        campaignType: comp.campaignType,
        subject: comp.subject || 'Test Notification',
        headline: comp.headline || comp.subject,
        bodyHtml: comp.bodyHtml || '<p>Test email preview.</p>',
        ctaLabel: comp.ctaLabel,
        ctaUrl: comp.ctaUrl,
      });
      setNotice(`Test email result: ${res.data.data?.status || 'SENT'}`);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Test email failed');
    }
  };

  const handleLaunchCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !(await appConfirm({
        title: 'Launch Campaign',
        message: `Confirm sending "${comp.subject}" via ${comp.channels.join(' + ')} to ${comp.audienceType}?`,
        tone: 'warning',
        confirmLabel: 'Send Campaign',
      }))
    ) {
      return;
    }
    setSending(true);
    setError('');
    setNotice('');
    try {
      await adminApi.post('/notifications/campaigns', {
        campaignType: comp.campaignType,
        subject: comp.subject,
        headline: comp.headline || comp.subject,
        bodyHtml: comp.bodyHtml,
        ctaLabel: comp.ctaLabel,
        ctaUrl: comp.ctaUrl,
        channels: comp.channels,
        audienceRules: buildAudienceRules(),
        requiresAcknowledgement: comp.requiresAcknowledgement,
        scheduledAt: comp.scheduledAt || null,
      });
      setNotice(comp.scheduledAt ? 'Campaign scheduled successfully.' : 'Campaign queued for asynchronous delivery.');
      setComp((c) => ({ ...c, subject: '', headline: '', bodyHtml: '' }));
      await loadAll();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to launch campaign');
    } finally {
      setSending(false);
    }
  };

  const handleRetryDelivery = async (id: string) => {
    try {
      const res = await adminApi.post(`/notifications/deliveries/${id}/retry`);
      setNotice(`Retry completed with status: ${res.data.data?.status}`);
      await loadAll();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Retry failed');
    }
  };

  const handleSaveSettings = async () => {
    if (!settings) return;
    try {
      await adminApi.put('/notifications/settings', settings);
      setNotice('Platform notification settings saved.');
      await loadAll();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to save platform settings');
    }
  };

  const toggleChannel = (ch: string) => {
    setComp((prev) => ({
      ...prev,
      channels: prev.channels.includes(ch)
        ? prev.channels.filter((c) => c !== ch)
        : [...prev.channels, ch],
    }));
  };

  const addTeamRecipient = async (field: string) => {
    const email = await appPrompt('Enter authorized team member email:', '', {
      title: 'Add Team Recipient',
      placeholder: 'admin@storler.com',
      confirmLabel: 'Next',
    });
    if (!email || !email.includes('@')) return;
    const name =
      (await appPrompt('Enter recipient name (optional):', '', {
        title: 'Recipient Name',
        placeholder: 'Full name',
        confirmLabel: 'Add Recipient',
      })) || '';
    setSettings((prev: any) => ({
      ...prev,
      [field]: [...(prev?.[field] || []), { email: email.trim().toLowerCase(), name, isActive: true }],
    }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Notifications & Communication Centre</h1>
          <p className="text-sm text-slate-500 mt-1">
            Resend delivery analytics, multi-channel announcements, delivery logs, and platform alert routing
          </p>
        </div>
        <button onClick={loadAll} className="btn-secondary text-sm">
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      {analytics?.config && (!analytics.config.resendConfigured || !analytics.config.webhookConfigured) && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-900 flex items-start gap-2.5">
          <AlertTriangle size={18} className="mt-0.5 shrink-0 text-amber-600" />
          <div>
            <strong>Resend Configuration Notice:</strong> Missing environment variables:{' '}
            <code className="font-mono">{(analytics.config.missingEnvVars || []).join(', ') || 'None'}</code>.
            Emails run in honest <code className="font-mono">DRY_RUN</code> mode until <code className="font-mono">RESEND_API_KEY</code> is configured.
          </div>
        </div>
      )}

      {notice && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800 flex items-center gap-2">
          <CheckCircle2 size={16} /> {notice}
        </div>
      )}
      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700 flex items-center gap-2">
          <AlertTriangle size={16} /> {error}
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        {[
          { key: 'analytics', label: 'Analytics & Health', icon: BarChart3 },
          { key: 'comms', label: 'Communication Centre', icon: Send },
          { key: 'deliveries', label: 'Delivery Logs', icon: Mail },
          { key: 'settings', label: 'Platform Alert Settings', icon: Settings },
        ].map((t: any) => {
          const Icon = t.icon;
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition ${
                active ? 'bg-indigo-600 text-white' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Icon size={15} /> {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: ANALYTICS */}
      {tab === 'analytics' && analytics && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { label: 'Total Notifications', value: analytics.totals.totalNotifications },
              { label: 'Emails Sent', value: analytics.totals.emailsSent },
              { label: 'Delivered (Webhook)', value: analytics.totals.emailsDelivered },
              { label: 'Success Rate', value: `${analytics.totals.deliverySuccessRate}%` },
              { label: 'Failed Deliveries', value: analytics.totals.emailsFailed },
              { label: 'Bounced / Complained', value: `${analytics.totals.emailsBounced} / ${analytics.totals.emailsComplained}` },
              { label: 'Suppressed', value: analytics.totals.emailsSuppressed },
              { label: 'Queue Pending / DLQ', value: `${analytics.totals.pendingQueue} / ${analytics.totals.deadLetterQueue}` },
            ].map((k) => (
              <div key={k.label} className="card p-4">
                <div className="text-xs font-medium text-slate-500 uppercase">{k.label}</div>
                <div className="text-2xl font-bold text-slate-900 mt-1">{k.value}</div>
              </div>
            ))}
          </div>

          <div className="card p-5">
            <h2 className="text-base font-bold text-slate-900 mb-3">Recent Security & System Alerts</h2>
            {(analytics.recentAlerts || []).length === 0 ? (
              <p className="text-sm text-slate-400">No recent security or infrastructure alerts.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {analytics.recentAlerts.map((al: any) => (
                  <div key={al._id} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                    <div>
                      <span className="font-semibold text-slate-900">{al.title}</span>
                      <p className="text-xs text-slate-500">{al.message}</p>
                    </div>
                    <span className="text-xs text-slate-400 whitespace-nowrap">{formatDate(al.createdAt)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: COMMUNICATION CENTRE */}
      {tab === 'comms' && (
        <div className="space-y-6">
          <form onSubmit={handleLaunchCampaign} className="card p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900">Compose Platform Announcement / Campaign</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="label">Campaign Type</label>
                <select
                  className="input"
                  value={comp.campaignType}
                  onChange={(e) => setComp({ ...comp, campaignType: e.target.value })}
                >
                  <option value="ANNOUNCEMENT">Platform Announcement</option>
                  <option value="MAINTENANCE">Planned Maintenance</option>
                  <option value="SECURITY">Emergency Security Notice</option>
                  <option value="BILLING">Subscription & Billing Notice</option>
                  <option value="FEATURE">Feature Announcement</option>
                  <option value="DIRECT_NOTICE">Direct Account Notice</option>
                  <option value="NEWSLETTER">Newsletter (Marketing Consent)</option>
                  <option value="PROMOTION">Promotional Offer (Marketing Consent)</option>
                </select>
              </div>
              <div>
                <label className="label">Target Audience</label>
                <select
                  className="input"
                  value={comp.audienceType}
                  onChange={(e) => setComp({ ...comp, audienceType: e.target.value })}
                >
                  <option value="ALL_USERS">All Active Users</option>
                  <option value="ALL_BUSINESSES">All Business Owners & Admins</option>
                  <option value="BUSINESS_OWNERS">Business Owners Only</option>
                  <option value="BY_PLAN">By Subscription Plan</option>
                  <option value="CUSTOM">Custom Email List</option>
                </select>
              </div>
              <div>
                <label className="label">Schedule Delivery (optional)</label>
                <input
                  type="datetime-local"
                  className="input"
                  value={comp.scheduledAt}
                  onChange={(e) => setComp({ ...comp, scheduledAt: e.target.value })}
                />
              </div>
            </div>

            {comp.audienceType === 'CUSTOM' && (
              <div>
                <label className="label">Custom Emails (comma or newline separated)</label>
                <textarea
                  className="input"
                  rows={2}
                  value={comp.customEmails}
                  onChange={(e) => setComp({ ...comp, customEmails: e.target.value })}
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Subject *</label>
                <input
                  className="input"
                  required
                  value={comp.subject}
                  onChange={(e) => setComp({ ...comp, subject: e.target.value })}
                />
              </div>
              <div>
                <label className="label">Headline</label>
                <input
                  className="input"
                  value={comp.headline}
                  onChange={(e) => setComp({ ...comp, headline: e.target.value })}
                />
              </div>
            </div>

            <div>
              <label className="label">Message Content (Safe HTML supported) *</label>
              <textarea
                className="input"
                rows={4}
                required
                placeholder="<p>Write your announcement here...</p>"
                value={comp.bodyHtml}
                onChange={(e) => setComp({ ...comp, bodyHtml: e.target.value })}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <div className="flex flex-wrap items-center gap-4 text-sm">
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" checked={comp.channels.includes('EMAIL')} onChange={() => toggleChannel('EMAIL')} />
                  Email (Resend)
                </label>
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" checked={comp.channels.includes('IN_APP')} onChange={() => toggleChannel('IN_APP')} />
                  In-App Notification
                </label>
                <label className="flex items-center gap-1.5 font-medium text-amber-800">
                  <input
                    type="checkbox"
                    checked={comp.requiresAcknowledgement}
                    onChange={(e) => setComp({ ...comp, requiresAcknowledgement: e.target.checked })}
                  />
                  Require Acknowledgement
                </label>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={handlePreviewAudience} className="btn-secondary text-xs">
                  Preview Audience {previewCount !== null ? `(${previewCount})` : ''}
                </button>
                <button type="button" onClick={handleSendTest} className="btn-secondary text-xs">
                  Send Test to Me
                </button>
                <button type="submit" disabled={sending} className="btn-primary text-sm">
                  <Send size={15} /> {sending ? 'Dispatching…' : comp.scheduledAt ? 'Schedule Campaign' : 'Send Now'}
                </button>
              </div>
            </div>
          </form>

          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="table-header">Campaign</th>
                    <th className="table-header">Channels</th>
                    <th className="table-header">Recipients</th>
                    <th className="table-header">Status</th>
                    <th className="table-header">Ack</th>
                    <th className="table-header text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {campaigns.map((c) => (
                    <tr key={c._id}>
                      <td className="table-cell">
                        <div className="font-semibold text-slate-900">{c.subject}</div>
                        <div className="text-xs text-slate-500">{c.campaignType} · {formatDate(c.createdAt)}</div>
                      </td>
                      <td className="table-cell text-xs">{(c.channels || []).join(', ')}</td>
                      <td className="table-cell text-xs">
                        {c.deliveryStatistics?.emailSent || 0} sent / {c.deliveryStatistics?.totalRecipients || 0} total
                      </td>
                      <td className="table-cell">
                        <span className="badge bg-indigo-50 text-indigo-700">{c.status}</span>
                      </td>
                      <td className="table-cell text-xs">{c.deliveryStatistics?.acknowledgedCount || 0}</td>
                      <td className="table-cell text-right">
                        {c.status === 'SCHEDULED' && (
                          <ActionButton
                            variant="delete"
                            title="Cancel Scheduled Campaign"
                            onClick={async () => {
                              await adminApi.post(`/notifications/campaigns/${c._id}/cancel`);
                              loadAll();
                            }}
                          >
                            <XCircle size={18} />
                          </ActionButton>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: DELIVERY LOGS */}
      {tab === 'deliveries' && (
        <div className="space-y-4">
          <div className="card p-4 flex flex-wrap gap-3">
            <input
              className="input flex-1 min-w-[220px]"
              placeholder="Search by recipient email or subject..."
              value={deliverySearch}
              onChange={(e) => setDeliverySearch(e.target.value)}
            />
            <select
              className="input w-auto"
              value={deliveryStatus}
              onChange={(e) => setDeliveryStatus(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="SENT">Sent</option>
              <option value="DELIVERED">Delivered</option>
              <option value="DELAYED">Delayed</option>
              <option value="BOUNCED">Bounced</option>
              <option value="COMPLAINED">Complained</option>
              <option value="FAILED">Failed</option>
              <option value="SUPPRESSED">Suppressed</option>
              <option value="DRY_RUN">Dry Run</option>
            </select>
          </div>
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="table-header">Recipient</th>
                    <th className="table-header">Subject / Template</th>
                    <th className="table-header">Status</th>
                    <th className="table-header">Error / Notes</th>
                    <th className="table-header text-right">Retry</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {deliveries.map((d) => (
                    <tr key={d._id}>
                      <td className="table-cell font-mono text-xs">{d.recipient}</td>
                      <td className="table-cell">
                        <div className="font-medium text-slate-900">{d.subject}</div>
                        <div className="text-xs text-slate-400">{d.templateKey} · {formatDate(d.createdAt)}</div>
                      </td>
                      <td className="table-cell">
                        <span
                          className={`badge ${
                            ['DELIVERED', 'SENT'].includes(d.status)
                              ? 'bg-emerald-100 text-emerald-700'
                              : ['FAILED', 'BOUNCED', 'COMPLAINED'].includes(d.status)
                              ? 'bg-red-100 text-red-700'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {d.status}
                        </span>
                      </td>
                      <td className="table-cell text-xs text-slate-500 max-w-xs truncate">{d.lastError || '—'}</td>
                      <td className="table-cell text-right">
                        {['FAILED', 'DELAYED', 'DRY_RUN'].includes(d.status) && (
                          <ActionButtonGroup>
                            <ActionButton variant="edit" title="Retry Delivery" onClick={() => handleRetryDelivery(d._id)}>
                              <RefreshCw size={18} />
                            </ActionButton>
                          </ActionButtonGroup>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: PLATFORM ALERT SETTINGS */}
      {tab === 'settings' && settings && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { field: 'platformRecipients', label: 'Platform Admin Recipients' },
              { field: 'securityTeamRecipients', label: 'Security Incident Team' },
              { field: 'techOpsRecipients', label: 'Technical Operations / Infra Team' },
              { field: 'billingTeamRecipients', label: 'Billing Administration Team' },
              { field: 'supportTeamRecipients', label: 'Customer Support Team' },
            ].map((team) => (
              <div key={team.field} className="card p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-slate-900 text-sm">{team.label}</h3>
                  <button
                    type="button"
                    onClick={() => addTeamRecipient(team.field)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600"
                  >
                    <Plus size={14} /> Add Recipient
                  </button>
                </div>
                {(settings[team.field] || []).length === 0 ? (
                  <p className="text-xs text-slate-400">No external team recipients configured.</p>
                ) : (
                  <div className="space-y-2">
                    {(settings[team.field] || []).map((r: any, idx: number) => (
                      <div key={idx} className="flex items-center justify-between bg-slate-50 px-3 py-2 rounded-lg text-xs">
                        <div>
                          <div className="font-semibold text-slate-800">{r.email}</div>
                          {r.name && <div className="text-slate-500">{r.name}</div>}
                        </div>
                        <ActionButton
                          variant="delete"
                          title="Remove Recipient"
                          onClick={() =>
                            setSettings({
                              ...settings,
                              [team.field]: settings[team.field].filter((_: any, i: number) => i !== idx),
                            })
                          }
                        >
                          <Trash2 size={16} />
                        </ActionButton>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
          <div className="flex justify-end">
            <button onClick={handleSaveSettings} className="btn-primary text-sm">
              <Save size={16} /> Save Platform Notification Settings
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
