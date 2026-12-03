'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Pencil, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';

interface Props { email: string; initial: { name: string; phone: string; company: string; gstin: string } }

export function EditProfileForm({ email, initial }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState(initial);
  const [state, setState] = useState<'idle' | 'saving' | 'ok' | 'error'>('idle');
  const [msg, setMsg] = useState('');
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF((p) => ({ ...p, [k]: e.target.value }));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (state === 'saving') return;
    setState('saving'); setMsg('');
    try {
      const res = await fetch('/api/users/me', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f) });
      const d = await res.json().catch(() => ({}));
      if (!res.ok || !d.success) throw new Error(d.error || 'Could not save your profile');
      setState('ok'); setMsg('Profile updated.');
      router.refresh();
    } catch (err: any) { setState('error'); setMsg(err.message); }
  }

  const input = 'w-full rounded-lg border border-[#EDE4D6] bg-white px-3 py-2.5 text-sm outline-none transition focus:border-[#681C2D] focus:ring-2 focus:ring-[#681C2D]/15';
  return (
    <section className="mb-8 rounded-xl border border-[#EDE4D6] bg-white p-5 sm:p-6" aria-labelledby="profile-heading">
      <div className="flex items-center justify-between gap-3">
        <h2 id="profile-heading" className="font-display text-xl font-bold text-[#24211F]">Profile details</h2>
        <button type="button" onClick={() => { setOpen((o) => !o); setState('idle'); setMsg(''); }} aria-expanded={open} className="inline-flex items-center gap-1.5 rounded-lg border border-[#EDE4D6] px-3 py-1.5 text-xs font-semibold text-[#681C2D] transition hover:bg-[#FAF7F0]"><Pencil size={13} aria-hidden /> {open ? 'Close' : 'Edit profile'}</button>
      </div>
      {!open ? (
        <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
          {[['Name', initial.name], ['Email', email], ['Phone', initial.phone], ['Company / GSTIN', [initial.company, initial.gstin].filter(Boolean).join(' · ')]].map(([k, v]) => (
            <div key={k}><dt className="text-[11px] uppercase tracking-wider text-stone-500">{k}</dt><dd className="mt-0.5 break-words font-medium text-[#24211F]">{v || '—'}</dd></div>
          ))}
        </dl>
      ) : (
        <form onSubmit={save} className="mt-4 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label htmlFor="p-name" className="mb-1 block text-xs font-semibold text-stone-700">Full name *</label><input id="p-name" required maxLength={120} autoComplete="name" value={f.name} onChange={set('name')} className={input} /></div>
            <div><label htmlFor="p-email" className="mb-1 block text-xs font-semibold text-stone-700">Email</label><input id="p-email" value={email} disabled className={`${input} bg-stone-50 text-stone-500`} /></div>
            <div><label htmlFor="p-phone" className="mb-1 block text-xs font-semibold text-stone-700">Phone</label><input id="p-phone" type="tel" maxLength={20} autoComplete="tel" value={f.phone} onChange={set('phone')} className={input} /></div>
            <div><label htmlFor="p-company" className="mb-1 block text-xs font-semibold text-stone-700">Company</label><input id="p-company" maxLength={160} autoComplete="organization" value={f.company} onChange={set('company')} className={input} /></div>
            <div><label htmlFor="p-gstin" className="mb-1 block text-xs font-semibold text-stone-700">GSTIN (optional)</label><input id="p-gstin" maxLength={15} value={f.gstin} onChange={set('gstin')} className={`${input} uppercase`} /></div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" disabled={state === 'saving'} className="inline-flex items-center gap-2 rounded-lg bg-[#681C2D] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#4A1420] active:scale-[0.98] disabled:opacity-60">{state === 'saving' && <Loader2 size={15} className="animate-spin" aria-hidden />}Save changes</button>
            <p role="status" aria-live="polite" className="text-sm">
              {state === 'ok' && <span className="flex items-center gap-1.5 text-emerald-700"><CheckCircle2 size={15} aria-hidden />{msg}</span>}
              {state === 'error' && <span className="flex items-center gap-1.5 text-rose-700"><AlertCircle size={15} aria-hidden />{msg}</span>}
            </p>
          </div>
        </form>
      )}
    </section>
  );
}
