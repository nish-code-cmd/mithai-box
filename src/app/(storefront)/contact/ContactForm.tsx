'use client';

import React, { useState } from 'react';
import { Send, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';

export function ContactForm() {
  const [f, setF] = useState({ name: '', email: '', phone: '', message: '', website: '' });
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const [msg, setMsg] = useState('');
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF((p) => ({ ...p, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (state === 'sending') return;
    setState('sending'); setMsg('');
    try {
      const res = await fetch('/api/wholesale-enquiries', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: f.name, email: f.email, phone: f.phone, message: f.message, boxType: 'General contact enquiry', website: f.website }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok || !d.success) throw new Error(d.error || 'Could not send your message. Please try again.');
      setState('done'); setMsg('Thank you — your message has been received. We will reply by email soon.');
      setF({ name: '', email: '', phone: '', message: '', website: '' });
    } catch (err: any) { setState('error'); setMsg(err.message); }
  }

  const input = 'w-full rounded-lg border border-[#EDE4D6] bg-white px-3 py-2.5 text-sm text-[#24211F] outline-none transition focus:border-[#681C2D] focus:ring-2 focus:ring-[#681C2D]/15';
  return (
    <form onSubmit={submit} className="space-y-4 rounded-xl border border-[#EDE4D6] bg-white p-6" noValidate={false}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label htmlFor="c-name" className="mb-1 block text-xs font-semibold text-stone-700">Your name *</label><input id="c-name" required maxLength={120} autoComplete="name" value={f.name} onChange={set('name')} className={input} /></div>
        <div><label htmlFor="c-email" className="mb-1 block text-xs font-semibold text-stone-700">Email *</label><input id="c-email" type="email" required maxLength={254} autoComplete="email" value={f.email} onChange={set('email')} className={input} /></div>
      </div>
      <div><label htmlFor="c-phone" className="mb-1 block text-xs font-semibold text-stone-700">Phone</label><input id="c-phone" type="tel" maxLength={20} autoComplete="tel" value={f.phone} onChange={set('phone')} className={input} /></div>
      <div><label htmlFor="c-msg" className="mb-1 block text-xs font-semibold text-stone-700">How can we help? *</label><textarea id="c-msg" required rows={5} maxLength={3000} value={f.message} onChange={set('message')} className={input} /></div>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden value={f.website} onChange={set('website')} className="hidden" />
      <button type="submit" disabled={state === 'sending'} className="inline-flex items-center gap-2 rounded-lg bg-[#681C2D] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#4A1420] active:scale-[0.98] disabled:opacity-60">
        {state === 'sending' ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Send size={16} aria-hidden />}{state === 'sending' ? 'Sending…' : 'Send message'}
      </button>
      <div role="status" aria-live="polite">
        {state === 'done' && <p className="flex items-start gap-2 text-sm text-emerald-700"><CheckCircle2 size={16} className="mt-0.5 shrink-0" aria-hidden />{msg}</p>}
        {state === 'error' && <p className="flex items-start gap-2 text-sm text-rose-700"><AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden />{msg}</p>}
      </div>
    </form>
  );
}
