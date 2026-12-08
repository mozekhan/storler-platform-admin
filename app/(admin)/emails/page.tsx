'use client';

import { useState, useEffect, useCallback } from 'react';
import { Mail, Send, Users, Eye, CheckCircle2, AlertTriangle, RefreshCw, Clock } from 'lucide-react';
import adminApi from '@/lib/api';
import Pagination from '@/components/Pagination';

const CATEGORIES = [
  { key: 'PROMOTION', label: 'Promotions', badge: 'bg-indigo-100 text-indigo-700', hint: 'Feature launches & product campaigns' },
  { key: 'NEWSLETTER', label: 'Newsletters', badge: 'bg-emerald-100 text-emerald-700', hint: 'Monthly updates & business tips' },
  { key: 'DISCOUNT_OFFER', label: 'Discount Offers', badge: 'bg-amber-100 text-amber-800', hint: 'Promo codes & seasonal upgrade offers' },
  { key: 'SECURITY', label: 'Security Alerts', badge: 'bg-red-100 text-red-700', hint: 'Account safety & security advisories' },
  { key: 'INFORMATION', label: 'Information', badge: 'bg-sky-100 text-sky-700', hint: 'General announcements & policy updates' },
  { key: 'MAINTENANCE', label: 'Maintenance', badge: 'bg-purple-100 text-purple-700', hint: 'Scheduled downtime & upgrades' },
];

const STARTER_TEMPLATES: Record<string, { subject: string; headline: string; body: string; ctaLabel: string }> = {
  PROMOTION: {
    subject: 'Introducing New AI Studio & Enterprise Tools on Storler',
    headline: 'Supercharge your stores with our latest release',
    body: '<p>Hello,</p><p>We have launched new AI Product Studio styles, faster multi-store reporting, and partial warehouse release tracking.</p><p>Sign in today to explore what is new for your business.</p>',
    ctaLabel: 'Explore New Features',
  },
  NEWSLETTER: {
    subject: 'Storler Monthly Digest — Tips to Grow Multi-Store Sales',
    headline: 'Your monthly Storler business update',
    body: '<p>Hello,</p><p>Here are this month’s highlights, inventory optimization tips, and platform updates to help you sell faster and stay in control.</p>',
    ctaLabel: 'Read More',
  },
  DISCOUNT_OFFER: {
    subject: 'Limited-Time Offer: Save 25% on Storler Pro & Enterprise',
    headline: 'Unlock Enterprise tools for 25% off',
    body: '<p>Hello,</p><p>Upgrade your Storler workspace this week and save <strong>25%</strong> on your first 3 months of Pro or Enterprise — including AI Product Studio, Catalogues, and Quotations.</p>',
    ctaLabel: 'Claim Discount',
  },
  SECURITY: {
    subject: 'Important Security Notice for Your Storler Account',
    headline: 'Keep your Storler workspace secure',
    body: '<p>Hello,</p><p>As part of our ongoing commitment to protecting your business data, we recommend reviewing your staff roles and updating passwords regularly.</p>',
    ctaLabel: 'Review Account Security',
  },
  INFORMATION: {
    subject: 'Important Update from the Storler Team',
    headline: 'Platform announcement',
    body: '<p>Hello,</p><p>We are writing to share an important update regarding your Storler account and upcoming platform improvements.</p>',
    ctaLabel: 'Learn More',
  },
  MAINTENANCE: {
    subject: 'Scheduled Maintenance Notice — Storler Platform',
    headline: 'Planned system maintenance window',
    body: '<p>Hello,</p><p>We will perform scheduled infrastructure maintenance to improve speed and reliability. Expected downtime is under 15 minutes, and all your data remains completely safe.</p>',
    ctaLabel: 'Check System Status',
  },
};

export default function BulkEmailsPage() {
  const [configured, setConfigured] = useState<boolean>(true);
  const [fromAddress, setFromAddress] = useState<string>('');

  const [category, setCategory] = useState('PROMOTION');
  const [audienceType, setAudienceType] = useState('ALL_USERS');
  const [planCode, setPlanCode] = useState('ENTERPRISE');
  const [subscriptionStatus, setSubscriptionStatus] = useState('EXPIRED');
  const [customEmails, setCustomEmails] = useState('');

  const [subject, setSubject] = useState('');
  const [headline, setHeadline] = useState('');
  const [bodyHtml, setBodyHtml] = useState('');
  const [ctaLabel, setCtaLabel] = useState('');
  const [ctaUrl, setCtaUrl] = useState('');

  const [audienceCount, setAudienceCount] = useState<number | null>(null);
  const [audienceSample, setAudienceSample] = useState<string[]>([]);
  const [previewing, setPreviewing] = useState(false);
  const [sending, setSending] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [history, setHistory] = useState<any[]>([]);
  const [historyPage, setHistoryPage] = useState(1);
  const [historyTotalPages, setHistoryTotalPages] = useState(1);
  const [historyTotal, setHistoryTotal] = useState(0);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const loadMeta = useCallback(async () => {
    try {
      const res = await adminApi.get('/emails/meta');
      const d = res.data?.data;
      if (d) {
        setConfigured(Boolean(d.configured));
        setFromAddress(d.fromAddress || '');
      }
    } catch {}
  }, []);

  const loadHistory = useCallback(async (page = 1) => {
    setLoadingHistory(true);
    try {
      const res = await adminApi.get('/emails/history', { params: { page, limit: 10 } });
      const d = res.data?.data;
      setHistory(d?.items || []);
      setHistoryTotalPages(d?.pagination?.pages || 1);
      setHistoryTotal(d?.pagination?.total || 0);
    } catch {
      setHistory([]);
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    loadMeta();
  }, [loadMeta]);

  useEffect(() => {
    loadHistory(historyPage);
  }, [historyPage, loadHistory]);

  const handlePreviewAudience = async () => {
    setPreviewing(true);
    setFeedback(null);
    try {
      const res = await adminApi.post('/emails/preview-audience', {
        audienceType,
        planCode: audienceType === 'BY_PLAN' ? planCode : undefined,
        subscriptionStatus: audienceType === 'BY_STATUS' ? subscriptionStatus : undefined,
        customEmails: audienceType === 'CUSTOM' ? customEmails : undefined,
      });
      setAudienceCount(res.data?.data?.count ?? 0);
      setAudienceSample(res.data?.data?.sample || []);
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to count recipients' });
    } finally {
      setPreviewing(false);
    }
  };

  const applyStarterTemplate = (catKey: string) => {
    setCategory(catKey);
    const tpl = STARTER_TEMPLATES[catKey];
    if (tpl) {
      setSubject(tpl.subject);
      setHeadline(tpl.headline);
      setBodyHtml(tpl.body);
      setCtaLabel(tpl.ctaLabel);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !bodyHtml.trim()) {
      setFeedback({ type: 'error', text: 'Subject and email body are required.' });
      return;
    }
    setSending(true);
    setFeedback(null);
    try {
      const res = await adminApi.post('/emails/bulk', {
        category,
        subject,
        headline: headline || subject,
        bodyHtml,
        ctaLabel,
        ctaUrl,
        audienceType,
        planCode: audienceType === 'BY_PLAN' ? planCode : undefined,
        subscriptionStatus: audienceType === 'BY_STATUS' ? subscriptionStatus : undefined,
        customEmails: audienceType === 'CUSTOM' ? customEmails : undefined,
      });
      setFeedback({ type: 'success', text: res.data?.message || 'Bulk email campaign sent.' });
      loadHistory(1);
      setHistoryPage(1);
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to send bulk email.' });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Mail className="text-indigo-600" size={24} />
            Bulk Email Campaigns (Resend)
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Send promotions, newsletters, discount offers, security alerts, announcements, and maintenance notices.
          </p>
        </div>
        <div className="text-xs text-slate-500">
          Sender: <span className="font-mono font-semibold text-slate-700">{fromAddress || 'Default'}</span>
        </div>
      </div>

      {!configured && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 flex items-start gap-2.5">
          <AlertTriangle size={18} className="shrink-0 mt-0.5" />
          <div>
            <strong>RESEND_API_KEY is not configured yet</strong> in the backend `.env`. Campaigns will execute in <strong>Dry Run</strong> mode until you add `RESEND_API_KEY` and `RESEND_FROM_EMAIL`.
          </div>
        </div>
      )}

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          {feedback.type === 'success' ? <CheckCircle2 size={18} /> : <AlertTriangle size={18} />}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Composer */}
        <form onSubmit={handleSend} className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-6 space-y-5">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
              1. Campaign Category (click to load starter template)
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {CATEGORIES.map((c) => (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => applyStarterTemplate(c.key)}
                  className={`text-left rounded-lg border p-2.5 transition ${
                    category === c.key
                      ? 'border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <span className={`inline-block text-[11px] font-bold px-2 py-0.5 rounded-full ${c.badge}`}>
                    {c.label}
                  </span>
                  <p className="text-[11px] text-slate-500 mt-1 line-clamp-1">{c.hint}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                <Users size={14} /> 2. Target Audience
              </label>
              <button
                type="button"
                onClick={handlePreviewAudience}
                disabled={previewing}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 inline-flex items-center gap-1"
              >
                <RefreshCw size={12} className={previewing ? 'animate-spin' : ''} />
                {previewing ? 'Counting...' : 'Check Recipient Count'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select
                value={audienceType}
                onChange={(e) => {
                  setAudienceType(e.target.value);
                  setAudienceCount(null);
                }}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="ALL_USERS">All Active Users</option>
                <option value="BUSINESS_OWNERS">All Business Owners</option>
                <option value="BY_PLAN">Business Owners by Subscription Plan</option>
                <option value="BY_STATUS">Business Owners by Subscription Status</option>
                <option value="CUSTOM">Custom Email List</option>
              </select>

              {audienceType === 'BY_PLAN' && (
                <select
                  value={planCode}
                  onChange={(e) => setPlanCode(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="FREE">FREE Plan</option>
                  <option value="BASIC">BASIC Plan</option>
                  <option value="PRO">PRO Plan</option>
                  <option value="ENTERPRISE">ENTERPRISE Plan</option>
                </select>
              )}

              {audienceType === 'BY_STATUS' && (
                <select
                  value={subscriptionStatus}
                  onChange={(e) => setSubscriptionStatus(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="ACTIVE">Active</option>
                  <option value="TRIAL">Trial</option>
                  <option value="PAST_DUE">Past Due (Grace Period)</option>
                  <option value="EXPIRED">Expired</option>
                </select>
              )}
            </div>

            {audienceType === 'CUSTOM' && (
              <textarea
                rows={3}
                value={customEmails}
                onChange={(e) => setCustomEmails(e.target.value)}
                placeholder="Enter email addresses separated by commas or new lines (e.g. alice@store.com, bob@shop.com)"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            )}

            {audienceCount !== null && (
              <div className="text-xs text-slate-600 bg-white rounded-md border border-slate-200 px-3 py-2">
                Matched <strong>{audienceCount}</strong> recipient(s)
                {audienceSample.length > 0 && (
                  <span className="text-slate-400"> — e.g. {audienceSample.slice(0, 4).join(', ')}</span>
                )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Email Subject *</label>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. Save 25% on Storler Enterprise this week"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Email Headline</label>
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="Main title inside the email body (defaults to subject)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Email Content (HTML supported) *</label>
            <textarea
              rows={7}
              required
              value={bodyHtml}
              onChange={(e) => setBodyHtml(e.target.value)}
              placeholder="<p>Hello,</p><p>Write your message here...</p>"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">CTA Button Label (optional)</label>
              <input
                type="text"
                value={ctaLabel}
                onChange={(e) => setCtaLabel(e.target.value)}
                placeholder="e.g. Upgrade Now"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">CTA Button URL (optional)</label>
              <input
                type="url"
                value={ctaUrl}
                onChange={(e) => setCtaUrl(e.target.value)}
                placeholder="https://storler.com/login"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setShowPreview((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Eye size={16} />
              {showPreview ? 'Hide Preview' : 'Live Preview'}
            </button>

            <button
              type="submit"
              disabled={sending}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              <Send size={16} />
              {sending ? 'Sending Campaign...' : 'Send Bulk Email'}
            </button>
          </div>
        </form>

        {/* Live Preview Panel */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col">
          <h2 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
            <Eye size={16} className="text-indigo-600" />
            Email Preview
          </h2>
          <div className="rounded-xl border border-slate-200 overflow-hidden bg-slate-50 flex-1">
            <div className="bg-[#17152F] text-white px-4 py-3 flex items-center justify-between">
              <span className="font-extrabold text-base">
                storler<span className="text-indigo-400">.</span>
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider bg-white/15 px-2 py-0.5 rounded-full">
                {CATEGORIES.find((c) => c.key === category)?.label || category}
              </span>
            </div>
            <div className="p-4 bg-white space-y-3">
              <div className="text-xs text-slate-400 border-b border-slate-100 pb-2">
                Subject: <span className="text-slate-700 font-semibold">{subject || '(No subject)'}</span>
              </div>
              <h3 className="text-base font-extrabold text-slate-900">{headline || subject || 'Headline preview'}</h3>
              <div
                className="text-xs text-slate-600 leading-relaxed prose prose-sm max-w-none"
                dangerouslySetInnerHTML={{ __html: bodyHtml || '<p>Your message content will appear here...</p>' }}
              />
              {ctaLabel && (
                <div className="pt-2">
                  <span className="inline-block rounded-lg bg-indigo-600 px-4 py-2 text-xs font-bold text-white">
                    {ctaLabel}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Campaign History */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Clock size={18} className="text-slate-500" />
            Campaign History ({historyTotal})
          </h2>
          <button
            type="button"
            onClick={() => loadHistory(historyPage)}
            className="text-xs font-semibold text-indigo-600 hover:underline"
          >
            Refresh
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 text-left">Category</th>
                <th className="px-4 py-3 text-left">Subject</th>
                <th className="px-4 py-3 text-left">Audience</th>
                <th className="px-4 py-3 text-left">Delivered</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-left">Sent At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loadingHistory ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                    Loading campaigns...
                  </td>
                </tr>
              ) : history.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                    No bulk email campaigns sent yet.
                  </td>
                </tr>
              ) : (
                history.map((c) => {
                  const cat = CATEGORIES.find((x) => x.key === c.category);
                  return (
                    <tr key={c._id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <span className={`inline-block text-[11px] font-bold px-2 py-0.5 rounded-full ${cat?.badge || 'bg-slate-100 text-slate-700'}`}>
                          {cat?.label || c.category}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-800 max-w-xs truncate">{c.subject}</td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {c.audienceType}
                        {c.audienceFilter?.planCode ? ` (${c.audienceFilter.planCode})` : ''}
                        {c.audienceFilter?.subscriptionStatus ? ` (${c.audienceFilter.subscriptionStatus})` : ''}
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold text-slate-700">
                        {c.sentCount} / {c.totalRecipients}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block text-[11px] font-bold px-2 py-0.5 rounded-full ${
                            c.status === 'SENT'
                              ? 'bg-emerald-100 text-emerald-700'
                              : c.status === 'DRY_RUN'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-red-100 text-red-700'
                          }`}
                        >
                          {c.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        {new Date(c.createdAt).toLocaleString()}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {historyTotalPages > 1 && (
          <div className="px-4 py-3 border-t border-slate-100">
            <Pagination
              page={historyPage}
              totalPages={historyTotalPages}
              total={historyTotal}
              onPageChange={setHistoryPage}
            />
          </div>
        )}
      </div>
    </div>
  );
}
