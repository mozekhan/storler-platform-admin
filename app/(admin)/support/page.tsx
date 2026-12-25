'use client';
import { useEffect, useState, useCallback } from 'react';
import adminApi from '@/lib/api';
import { LifeBuoy, Send, Settings, Save, Search } from 'lucide-react';

const STATUS_BADGES: Record<string, string> = {
  OPEN: 'bg-blue-50 text-blue-700',
  IN_PROGRESS: 'bg-indigo-50 text-indigo-700',
  AWAITING_BUSINESS_RESPONSE: 'bg-amber-50 text-amber-700',
  RESOLVED: 'bg-emerald-50 text-emerald-700',
  CLOSED: 'bg-gray-100 text-gray-600',
};

export default function AdminSupportPage() {
  const [tab, setTab] = useState<'tickets' | 'channels'>('tickets');
  const [tickets, setTickets] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [replyText, setReplyText] = useState('');
  const [replyStatus, setReplyStatus] = useState('AWAITING_BUSINESS_RESPONSE');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');

  const [channels, setChannels] = useState({
    supportEmail: 'support@storler.com',
    supportPhone: '',
    whatsappNumber: '',
    liveChatUrl: '',
    supportHours: 'Mon – Sat, 8:00 AM – 6:00 PM WAT',
    responseSla: 'Usually responds within 2–4 business hours',
    enableInAppTickets: true,
    enableEmail: true,
    enableWhatsapp: false,
    enablePhone: false,
  });

  const loadTickets = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.get('/support/tickets', {
        params: {
          limit: 40,
          ...(statusFilter ? { status: statusFilter } : {}),
          ...(search.trim() ? { search: search.trim() } : {}),
        },
      });
      const list = res.data?.data || [];
      setTickets(list);
      if (selected) {
        const updated = list.find((t: any) => t._id === selected._id);
        if (updated) setSelected(updated);
      }
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, selected?._id]);

  const loadChannels = useCallback(async () => {
    try {
      const res = await adminApi.get('/support/channels');
      if (res.data?.data) setChannels((prev) => ({ ...prev, ...res.data.data }));
    } catch {}
  }, []);

  useEffect(() => {
    loadTickets();
    loadChannels();
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      loadTickets();
    }, 15000);
    return () => clearInterval(timer);
  }, [loadTickets]);

  useEffect(() => {
    const t = setTimeout(loadTickets, 250);
    return () => clearTimeout(t);
  }, [statusFilter, search]);

  async function handleReply(e: React.FormEvent) {
    e.preventDefault();
    if (!selected || !replyText.trim()) return;
    setSaving(true);
    try {
      const res = await adminApi.post(`/support/tickets/${selected._id}/reply`, {
        body: replyText.trim(),
        status: replyStatus,
      });
      setSelected(res.data?.data || selected);
      setReplyText('');
      await loadTickets();
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusChange(newStatus: string) {
    if (!selected) return;
    const res = await adminApi.patch(`/support/tickets/${selected._id}/status`, { status: newStatus });
    setSelected(res.data?.data || selected);
    await loadTickets();
  }

  async function handleSaveChannels(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice('');
    try {
      await adminApi.put('/support/channels', channels);
      setNotice('Support channel settings saved and live across Mobile & Enterprise Web.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <LifeBuoy size={24} className="text-indigo-600" /> Business Support Desk
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Respond to incoming business tickets and configure official Storler support channels
          </p>
        </div>
        <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200">
          <button
            type="button"
            onClick={() => setTab('tickets')}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold ${
              tab === 'tickets' ? 'bg-indigo-600 text-white' : 'text-slate-600'
            }`}
          >
            Support Tickets ({tickets.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('channels')}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 ${
              tab === 'channels' ? 'bg-indigo-600 text-white' : 'text-slate-600'
            }`}
          >
            <Settings size={13} /> Support Channels
          </button>
        </div>
      </div>

      {notice && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800">
          {notice}
        </div>
      )}

      {tab === 'channels' ? (
        <form onSubmit={handleSaveChannels} className="bg-white rounded-2xl border border-slate-200 p-6 max-w-2xl space-y-4">
          <h2 className="font-bold text-slate-900">Official Support Contact Configuration</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Support Email</label>
              <input
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={channels.supportEmail}
                onChange={(e) => setChannels((c) => ({ ...c, supportEmail: e.target.value }))}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Support Phone</label>
              <input
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                placeholder="+234 800 000 0000"
                value={channels.supportPhone}
                onChange={(e) => setChannels((c) => ({ ...c, supportPhone: e.target.value }))}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">WhatsApp Number</label>
              <input
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                placeholder="+234 800 000 0000"
                value={channels.whatsappNumber}
                onChange={(e) => setChannels((c) => ({ ...c, whatsappNumber: e.target.value }))}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Support Hours</label>
              <input
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={channels.supportHours}
                onChange={(e) => setChannels((c) => ({ ...c, supportHours: e.target.value }))}
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Response SLA Message</label>
            <input
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={channels.responseSla}
              onChange={(e) => setChannels((c) => ({ ...c, responseSla: e.target.value }))}
            />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 text-xs font-semibold text-slate-700">
            {[
              ['enableInAppTickets', 'In-App Tickets'],
              ['enableEmail', 'Email'],
              ['enableWhatsapp', 'WhatsApp'],
              ['enablePhone', 'Phone'],
            ].map(([key, label]) => (
              <label key={key} className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean((channels as any)[key])}
                  onChange={(e) => setChannels((c) => ({ ...c, [key]: e.target.checked }))}
                />
                {label}
              </label>
            ))}
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-700"
          >
            <Save size={15} /> {saving ? 'Saving…' : 'Save Channels'}
          </button>
        </form>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm"
                placeholder="Search ticket #, subject…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="OPEN">Open</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="AWAITING_BUSINESS_RESPONSE">Awaiting Business Response</option>
              <option value="RESOLVED">Resolved</option>
              <option value="CLOSED">Closed</option>
            </select>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 overflow-hidden">
              {loading ? (
                <div className="p-8 text-center text-sm text-slate-400">Loading tickets…</div>
              ) : tickets.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-400">No support tickets found.</div>
              ) : (
                <div className="divide-y divide-slate-100 max-h-[560px] overflow-y-auto">
                  {tickets.map((t) => (
                    <button
                      key={t._id}
                      type="button"
                      onClick={() => setSelected(t)}
                      className={`w-full text-left p-4 hover:bg-slate-50 ${
                        selected?._id === t._id ? 'bg-indigo-50/60' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-mono font-bold text-indigo-600">{t.ticketNumber}</span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${STATUS_BADGES[t.status] || ''}`}>
                          {String(t.status || '').replace(/_/g, ' ')}
                        </span>
                      </div>
                      <p className="font-semibold text-sm text-slate-900 mt-1 line-clamp-1">{t.subject}</p>
                      <p className="text-xs text-slate-500 mt-1">
                        {t.businessId?.name || 'Business'}
                        {t.storeId?.name ? ` • ${t.storeId.name}` : ''} · {t.category}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 flex flex-col min-h-[460px]">
              {!selected ? (
                <div className="flex-1 flex items-center justify-center p-8 text-sm text-slate-400">
                  Select a ticket to inspect details and respond.
                </div>
              ) : (
                <>
                  <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <span className="text-xs font-mono font-bold text-indigo-600">{selected.ticketNumber}</span>
                      <h3 className="font-bold text-slate-900">{selected.subject}</h3>
                      <p className="text-xs text-slate-500">
                        {selected.businessId?.name} ({selected.createdBy?.email})
                        {selected.storeId?.name ? ` · Store: ${selected.storeId.name}` : ''}
                      </p>
                    </div>
                    <select
                      className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold"
                      value={selected.status}
                      onChange={(e) => handleStatusChange(e.target.value)}
                    >
                      <option value="OPEN">Open</option>
                      <option value="IN_PROGRESS">In Progress</option>
                      <option value="AWAITING_BUSINESS_RESPONSE">Awaiting Business</option>
                      <option value="RESOLVED">Resolved</option>
                      <option value="CLOSED">Closed</option>
                    </select>
                  </div>
                  <div className="flex-1 p-4 space-y-3 overflow-y-auto max-h-[360px]">
                    {(selected.messages || []).map((m: any, idx: number) => (
                      <div
                        key={m._id || idx}
                        className={`rounded-xl p-3 text-sm max-w-[88%] ${
                          m.senderType === 'ADMIN'
                            ? 'bg-indigo-600 text-white ml-auto'
                            : 'bg-slate-100 text-slate-900 mr-auto'
                        }`}
                      >
                        <div className="text-[11px] opacity-80 font-semibold mb-1">
                          {m.senderName || m.senderType}
                        </div>
                        <p className="whitespace-pre-line">{m.body}</p>
                      </div>
                    ))}
                  </div>
                  <form onSubmit={handleReply} className="p-4 border-t border-slate-100 space-y-2">
                    <div className="flex gap-2">
                      <input
                        className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm"
                        placeholder="Reply to business…"
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                      />
                      <select
                        className="rounded-xl border border-slate-300 px-2.5 py-2 text-xs"
                        value={replyStatus}
                        onChange={(e) => setReplyStatus(e.target.value)}
                      >
                        <option value="AWAITING_BUSINESS_RESPONSE">Await Business</option>
                        <option value="IN_PROGRESS">In Progress</option>
                        <option value="RESOLVED">Mark Resolved</option>
                      </select>
                      <button
                        type="submit"
                        disabled={saving || !replyText.trim()}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white"
                      >
                        <Send size={14} /> Send
                      </button>
                    </div>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
