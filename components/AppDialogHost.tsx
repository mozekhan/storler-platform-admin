'use client';
import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, XCircle, X } from 'lucide-react';
import { subscribeDialog, resolveDialog, DialogState } from '@/lib/dialogStore';

const TONE_STYLES = {
  info: { Icon: Info, iconBg: 'bg-indigo-50 text-indigo-600 border-indigo-200/70', btn: 'bg-indigo-600 hover:bg-indigo-700 text-white' },
  success: { Icon: CheckCircle2, iconBg: 'bg-emerald-50 text-emerald-600 border-emerald-200/70', btn: 'bg-emerald-600 hover:bg-emerald-700 text-white' },
  warning: { Icon: AlertTriangle, iconBg: 'bg-amber-50 text-amber-600 border-amber-200/70', btn: 'bg-amber-600 hover:bg-amber-700 text-white' },
  danger: { Icon: XCircle, iconBg: 'bg-red-50 text-red-600 border-red-200/70', btn: 'bg-red-600 hover:bg-red-700 text-white' },
};

export function AppDialogHost() {
  const [dialog, setDialog] = useState<DialogState>({ open: false, mode: 'alert', title: '', message: '', tone: 'info' });
  const [inputVal, setInputVal] = useState('');

  useEffect(() => subscribeDialog((next) => {
    setDialog(next);
    if (next.open && next.mode === 'prompt') setInputVal(next.defaultValue || '');
  }), []);

  if (!dialog.open) return null;
  const cfg = TONE_STYLES[dialog.tone || 'info'] || TONE_STYLES.info;
  const Icon = cfg.Icon;
  const dismiss = () => resolveDialog(dialog.mode === 'prompt' ? null : false);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/55 backdrop-blur-xs p-4" onClick={dismiss}>
      <div role="dialog" aria-modal="true" className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <button type="button" onClick={dismiss} aria-label="Close dialog" className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"><X size={18} /></button>
        <div className="flex items-start gap-3.5 pr-6">
          <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${cfg.iconBg}`}><Icon size={22} /></div>
          <div className="min-w-0 flex-1">
            <h3 className="text-base font-bold text-slate-900">{dialog.title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600 whitespace-pre-line">{dialog.message}</p>
          </div>
        </div>
        {dialog.mode === 'prompt' && (
          <input type="text" autoFocus value={inputVal} onChange={(e) => setInputVal(e.target.value)} placeholder={dialog.placeholder || ''} onKeyDown={(e) => { if (e.key === 'Enter') resolveDialog(inputVal); }} className="mt-4 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100" />
        )}
        <div className="mt-6 flex items-center justify-end gap-2.5">
          {dialog.mode !== 'alert' && (
            <button type="button" onClick={dismiss} className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer">{dialog.cancelLabel || 'Cancel'}</button>
          )}
          <button type="button" onClick={() => resolveDialog(dialog.mode === 'prompt' ? inputVal : true)} className={`rounded-xl px-4 py-2 text-sm font-semibold shadow-xs transition cursor-pointer ${cfg.btn}`}>{dialog.confirmLabel || 'OK'}</button>
        </div>
      </div>
    </div>
  );
}
