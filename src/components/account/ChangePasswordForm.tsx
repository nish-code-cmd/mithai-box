'use client';

import React, { useState } from 'react';
import { KeyRound, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';

export function ChangePasswordForm() {
  const [open, setOpen] = useState(false);
  const [cur, setCur] = useState('');
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const [state, setState] = useState<'idle' | 'saving' | 'ok' | 'error'>('idle');
  const [msg, setMsg] = useState('');
  const input = 'w-full rounded-lg border border-[#EDE4D6] bg-white px-3 py-2.5 text-base sm:text-sm outline-none transition focus:border-[#681C2D] focus:ring-2 focus:ring-[#681C2D]/15';

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (state === 'saving') return;
    if (next !== again) { setState('error'); setMsg('The two new passwords do not match.'); return; }
    setState('saving'); setMsg('');
    try {
      const r = await fetch('/api/users/password', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ currentPassword: cur, newPassword: next }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.success) throw new Error(d.error || 'Could not change the password');
      setCur(''); setNext(''); setAgain(''); setState('ok'); setMsg('Password changed. Other devices have been signed out.');
    } catch (err) { setState('error'); setMsg((err as Error).message); }
  }

  return (
    <div className="bg-white border border-[#EDE4D6] rounded-2xl p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-display text-lg font-bold text-[#24211F] flex items-center gap-2"><KeyRound size={18} className="text-[#681C2D]" /> Password &amp; security</h3>
        <button type="button" onClick={() => { setOpen((o) => !o); setState('idle'); setMsg(''); }} className="text-xs font-semibold text-[#681C2D] hover:underline" aria-expanded={open}>{open ? 'Close' : 'Change password'}</button>
      </div>
      {open && (
        <form onSubmit={submit} className="mt-4 grid gap-3 sm:grid-cols-3">
          <input type="password" autoComplete="current-password" required value={cur} onChange={(e) => setCur(e.target.value)} placeholder="Current password" aria-label="Current password" className={input} />
          <input type="password" autoComplete="new-password" required value={next} onChange={(e) => setNext(e.target.value)} placeholder="New password (10+ characters)" aria-label="New password" className={input} />
          <input type="password" autoComplete="new-password" required value={again} onChange={(e) => setAgain(e.target.value)} placeholder="Repeat new password" aria-label="Repeat new password" className={input} />
          <div className="sm:col-span-3 flex flex-wrap items-center gap-3">
            <button type="submit" disabled={state === 'saving'} className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#681C2D] px-5 text-sm font-semibold text-white hover:bg-[#8B2B3F] disabled:opacity-60">{state === 'saving' ? <><Loader2 size={14} className="animate-spin" /> Saving…</> : 'Update password'}</button>
            {msg && <p role="status" className={`flex items-center gap-1.5 text-xs font-semibold ${state === 'ok' ? 'text-emerald-700' : 'text-rose-700'}`}>{state === 'ok' ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}{msg}</p>}
          </div>
          <p className="sm:col-span-3 text-[11px] text-stone-400">At least 10 characters with a letter and a number. Avoid common passwords and your email name.</p>
        </form>
      )}
    </div>
  );
}
