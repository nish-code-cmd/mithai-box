'use client';

import React, { useState } from 'react';
import { Check, Eye, EyeOff, KeyRound, Loader2, LogOut, ShieldCheck, UserRound } from 'lucide-react';

const input = 'w-full rounded-lg border border-[#EDE4D6] bg-white px-3 py-2.5 text-base sm:text-sm text-[#24211F] outline-none transition focus:border-[#681C2D] focus:ring-2 focus:ring-[#681C2D]/15';
const label = 'mb-1 block text-xs font-semibold text-stone-600';

type Msg = { kind: 'ok' | 'err'; text: string } | null;
const Notice = ({ m }: { m: Msg }) => m && (
  <p role="status" className={`flex items-center gap-1.5 text-xs font-semibold ${m.kind === 'ok' ? 'text-emerald-700' : 'text-rose-700'}`}>{m.kind === 'ok' && <Check size={14} />}{m.text}</p>
);

const RULES = [
  { test: (p: string) => p.length >= 12, text: '12+ characters' },
  { test: (p: string) => /[A-Z]/.test(p), text: 'Uppercase' },
  { test: (p: string) => /[a-z]/.test(p), text: 'Lowercase' },
  { test: (p: string) => /[0-9]/.test(p), text: 'Number' },
  { test: (p: string) => /[^A-Za-z0-9]/.test(p), text: 'Symbol' },
];

export default function AdminAccountForms({ profile }: { profile: { name: string; phone: string; email: string; role: string; createdAt: string | null } }) {
  const [name, setName] = useState(profile.name);
  const [phone, setPhone] = useState(profile.phone);
  const [pm, setPm] = useState<Msg>(null);
  const [saving, setSaving] = useState(false);

  const [cur, setCur] = useState('');
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const [show, setShow] = useState(false);
  const [wm, setWm] = useState<Msg>(null);
  const [changing, setChanging] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault(); setSaving(true); setPm(null);
    try {
      const r = await fetch('/api/admin/account', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, phone }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || d.success === false) throw new Error(d.error || 'Could not save');
      setPm({ kind: 'ok', text: 'Profile updated.' });
    } catch (err) { setPm({ kind: 'err', text: (err as Error).message }); } finally { setSaving(false); }
  }

  const strong = RULES.every((r) => r.test(next));
  const match = next !== '' && next === again;

  async function changePassword(e: React.FormEvent) {
    e.preventDefault(); setWm(null);
    if (!strong) return setWm({ kind: 'err', text: 'The new password does not meet all the rules.' });
    if (!match) return setWm({ kind: 'err', text: 'The two new passwords do not match.' });
    setChanging(true);
    try {
      const r = await fetch('/api/admin/account/password', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ currentPassword: cur, newPassword: next }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || d.success === false) throw new Error(d.error || 'Could not change the password');
      setCur(''); setNext(''); setAgain('');
      setWm({ kind: 'ok', text: 'Password changed. Use it the next time you sign in.' });
    } catch (err) { setWm({ kind: 'err', text: (err as Error).message }); } finally { setChanging(false); }
  }

  async function signOut() {
    setSigningOut(true);
    try { await fetch('/api/admin/auth/logout', { method: 'POST' }); } finally { window.location.href = '/admin/login'; }
  }

  const card = 'rounded-2xl border border-[#EDE4D6] bg-white p-4 shadow-sm sm:p-6';
  const head = (Icon: React.ElementType, t: string, d: string) => (
    <div className="mb-4 flex items-start gap-3 border-b border-[#EDE4D6] pb-4">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#681C2D]/10 text-[#681C2D]"><Icon size={18} aria-hidden /></span>
      <div><h2 className="font-display text-lg font-bold text-[#24211F]">{t}</h2><p className="text-xs text-stone-500">{d}</p></div>
    </div>
  );

  return (
    <div className="space-y-5 sm:space-y-6">
      <section className={card}>
        {head(UserRound, 'Your profile', 'How your name appears in the admin panel.')}
        <form onSubmit={saveProfile} className="grid gap-4 sm:grid-cols-2">
          <div><label className={label} htmlFor="ac-name">Full name</label><input id="ac-name" value={name} onChange={(e) => { setName(e.target.value); setPm(null); }} maxLength={80} required className={input} /></div>
          <div><label className={label} htmlFor="ac-phone">Phone</label><input id="ac-phone" inputMode="tel" value={phone} onChange={(e) => { setPhone(e.target.value); setPm(null); }} className={input} placeholder="Optional" /></div>
          <div><label className={label} htmlFor="ac-email">Sign-in email</label><input id="ac-email" value={profile.email} readOnly className={`${input} bg-[#FAF7F0] text-stone-500`} /></div>
          <div><label className={label} htmlFor="ac-role">Role</label><input id="ac-role" value={profile.role === 'superadmin' ? 'Super Admin' : 'Admin'} readOnly className={`${input} bg-[#FAF7F0] text-stone-500`} /></div>
          <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
            <button type="submit" disabled={saving} className="inline-flex h-11 min-w-32 items-center justify-center gap-2 rounded-lg bg-[#681C2D] px-6 text-sm font-semibold text-white transition hover:bg-[#8B2B3F] active:scale-[0.98] disabled:opacity-60">{saving ? <><Loader2 size={15} className="animate-spin" /> Saving…</> : 'Save profile'}</button>
            <Notice m={pm} />
          </div>
        </form>
      </section>

      <section className={card}>
        {head(KeyRound, 'Change password', 'Use a long password you do not use anywhere else.')}
        <form onSubmit={changePassword} className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2"><label className={label} htmlFor="pw-cur">Current password</label><input id="pw-cur" type={show ? 'text' : 'password'} autoComplete="current-password" value={cur} onChange={(e) => { setCur(e.target.value); setWm(null); }} required className={input} /></div>
          <div><label className={label} htmlFor="pw-new">New password</label><input id="pw-new" type={show ? 'text' : 'password'} autoComplete="new-password" value={next} onChange={(e) => { setNext(e.target.value); setWm(null); }} required className={input} /></div>
          <div><label className={label} htmlFor="pw-again">Repeat new password</label><input id="pw-again" type={show ? 'text' : 'password'} autoComplete="new-password" value={again} onChange={(e) => { setAgain(e.target.value); setWm(null); }} required className={`${input} ${again && !match ? 'border-rose-400' : ''}`} /></div>
          <ul className="flex flex-wrap gap-1.5 sm:col-span-2" aria-label="Password rules">
            {RULES.map((r) => <li key={r.text} className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${next && r.test(next) ? 'bg-emerald-50 text-emerald-700' : 'bg-stone-100 text-stone-500'}`}>{r.text}</li>)}
          </ul>
          <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
            <button type="submit" disabled={changing} className="inline-flex h-11 min-w-40 items-center justify-center gap-2 rounded-lg bg-[#681C2D] px-6 text-sm font-semibold text-white transition hover:bg-[#8B2B3F] active:scale-[0.98] disabled:opacity-60">{changing ? <><Loader2 size={15} className="animate-spin" /> Updating…</> : 'Change password'}</button>
            <button type="button" onClick={() => setShow((v) => !v)} className="inline-flex h-11 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold text-stone-500 hover:bg-[#FAF7F0]">{show ? <EyeOff size={15} /> : <Eye size={15} />}{show ? 'Hide' : 'Show'} passwords</button>
            <Notice m={wm} />
          </div>
        </form>
      </section>

      <section className={card}>
        {head(ShieldCheck, 'Session', 'Sign out of the admin panel on this device.')}
        <p className="mb-4 text-xs text-stone-500">Your admin session lasts a few hours and ends automatically. Sign out when you use a shared computer.{profile.createdAt ? ` Account created ${new Date(profile.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}.` : ''}</p>
        <button type="button" onClick={signOut} disabled={signingOut} className="inline-flex h-11 items-center gap-2 rounded-lg border border-rose-200 px-5 text-sm font-semibold text-rose-700 transition hover:bg-rose-50 disabled:opacity-60"><LogOut size={15} /> {signingOut ? 'Signing out…' : 'Sign out'}</button>
      </section>
    </div>
  );
}
