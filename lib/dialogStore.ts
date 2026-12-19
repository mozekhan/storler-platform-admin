// lib/dialogStore.ts
export type DialogTone = 'info' | 'success' | 'warning' | 'danger';
export interface DialogOptions {
  mode: 'alert' | 'confirm' | 'prompt';
  title: string;
  message: string;
  tone?: DialogTone;
  confirmLabel?: string;
  cancelLabel?: string;
  defaultValue?: string;
  placeholder?: string;
}
export interface DialogState extends DialogOptions { open: boolean; }
type Listener = (state: DialogState) => void;
let current: DialogState = { open: false, mode: 'alert', title: '', message: '', tone: 'info', confirmLabel: 'OK', cancelLabel: 'Cancel', defaultValue: '', placeholder: '' };
let resolver: ((value: any) => void) | null = null;
const listeners = new Set<Listener>();
function emit() { listeners.forEach((fn) => fn({ ...current })); }
export function subscribeDialog(fn: Listener): () => void { listeners.add(fn); fn({ ...current }); return () => { listeners.delete(fn); }; }
export function resolveDialog(result: boolean | string | null) { const cb = resolver; resolver = null; current = { ...current, open: false }; emit(); if (cb) cb(result); }
export function appConfirm(messageOrOpts: string | Omit<DialogOptions, 'mode'>): Promise<boolean> {
  const opts = typeof messageOrOpts === 'string'
    ? { title: 'Confirm Action', message: messageOrOpts, tone: (/delete|remove|clear|cancel/i.test(messageOrOpts) ? 'danger' : 'warning') as DialogTone, confirmLabel: 'Confirm', cancelLabel: 'Cancel' }
    : messageOrOpts;
  return new Promise<boolean>((resolve) => { if (resolver) resolver(false); resolver = resolve; current = { open: true, mode: 'confirm', title: opts.title || 'Confirm Action', message: opts.message, tone: opts.tone || 'warning', confirmLabel: opts.confirmLabel || 'Confirm', cancelLabel: opts.cancelLabel || 'Cancel' }; emit(); });
}
export function appPrompt(message: string, defaultValue = '', opts: Partial<DialogOptions> = {}): Promise<string | null> {
  return new Promise<string | null>((resolve) => { if (resolver) resolver(null); resolver = resolve; current = { open: true, mode: 'prompt', title: opts.title || 'Enter Details', message, tone: opts.tone || 'info', confirmLabel: opts.confirmLabel || 'Submit', cancelLabel: opts.cancelLabel || 'Cancel', defaultValue, placeholder: opts.placeholder || '' }; emit(); });
}
