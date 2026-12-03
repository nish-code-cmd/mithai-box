'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Lock, Mail, ShieldCheck, ArrowRight, AlertCircle, Eye, EyeOff, CheckCircle2, Loader2, ArrowLeft, KeyRound } from 'lucide-react';

const fieldCls =
  'h-12 w-full rounded-xl border border-white/15 bg-white/[0.06] pl-11 pr-11 text-[15px] text-[#FAF7EF] outline-none transition placeholder:text-white/35 focus:border-[#C6A46A] focus:bg-white/[0.09] focus:ring-4 focus:ring-[#C6A46A]/15 disabled:opacity-60';

export default function AdminLoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [capsOn, setCapsOn] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const alertRef = useRef<HTMLDivElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);

  useEffect(() => { emailRef.current?.focus(); }, []);
  useEffect(() => { if (error) alertRef.current?.focus(); }, [error]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    if (!email.trim() || !password) {
      setError('Please enter your admin email and password.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const r = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.success) {
        throw new Error([d.error || 'Invalid admin credentials. Please verify your email and password.', d.detail && `[dev] ${d.detail}`].filter(Boolean).join(' — '));
      }
      setSuccess(true);
      const ret = new URLSearchParams(window.location.search).get('returnUrl');
      const dest = ret && /^\/admin(\/|$)/.test(ret) && !ret.startsWith('//') ? ret : '/admin';
      setTimeout(() => { window.location.href = dest; }, 700);
    } catch (err: any) {
      setError(err?.message || 'Authentication failed. Please try again.');
      setLoading(false);
    }
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#1B0A10] px-4 py-10 text-[#FAF7EF]">
      {/* Ambient background */}
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(1200px_600px_at_50%_-10%,#4A1020_0%,transparent_60%),radial-gradient(800px_500px_at_100%_100%,#681B2D55_0%,transparent_60%)]" />
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.08] [background-image:radial-gradient(#C6A46A_1px,transparent_1px)] [background-size:28px_28px]" />
      <div aria-hidden className="pointer-events-none absolute -left-24 top-1/4 h-72 w-72 rounded-full bg-[#C6A46A]/10 blur-3xl motion-safe:animate-[adminFloat_9s_ease-in-out_infinite]" />
      <div aria-hidden className="pointer-events-none absolute -right-24 bottom-1/4 h-80 w-80 rounded-full bg-[#681B2D]/40 blur-3xl motion-safe:animate-[adminFloat_11s_ease-in-out_infinite_reverse]" />

      <div className="relative w-full max-w-[440px] motion-safe:animate-[adminRise_600ms_cubic-bezier(0.16,1,0.3,1)_both]">
        <div className="mb-7 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[#C6A46A]/50 bg-[#FAF7EF] shadow-[0_10px_40px_rgba(0,0,0,0.45)] motion-safe:animate-[adminGlow_3.2s_ease-in-out_infinite]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/brand/logo-badge.webp" alt="" width={64} height={64} className="h-full w-full rounded-2xl object-contain" />
          </div>
          <h1 className="mt-5 font-display text-3xl font-bold tracking-tight">Admin Portal</h1>
          <p className="mt-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#C6A46A]">Mithai Box Wala · Ajay Packers</p>
        </div>

        <div className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.045] shadow-[0_30px_80px_rgba(0,0,0,0.5)] backdrop-blur-xl">
          {success ? (
            <div role="status" className="px-8 py-14 text-center">
              <CheckCircle2 size={52} className="mx-auto text-emerald-400 motion-safe:animate-[adminPop_500ms_cubic-bezier(0.34,1.56,0.64,1)_both]" aria-hidden />
              <p className="mt-5 font-display text-2xl font-bold">Access granted</p>
              <p className="mt-1.5 flex items-center justify-center gap-2 text-sm text-white/60"><Loader2 size={15} className="animate-spin" aria-hidden /> Opening your dashboard…</p>
            </div>
          ) : (
            <form onSubmit={handleLogin} noValidate className="space-y-5 p-7 sm:p-8">
              <div aria-live="assertive">
                {error && (
                  <div ref={alertRef} tabIndex={-1} role="alert" className="flex items-start gap-2.5 rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm leading-relaxed text-rose-100 outline-none motion-safe:animate-[adminShake_380ms_ease]">
                    <AlertCircle size={17} className="mt-0.5 shrink-0 text-rose-300" aria-hidden />
                    <span>{error}</span>
                  </div>
                )}
              </div>

              <div>
                <label htmlFor="admin-email" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#C6A46A]">Admin email</label>
                <div className="relative">
                  <Mail size={17} aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-white/40" />
                  <input ref={emailRef} id="admin-email" type="email" inputMode="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin@yourdomain.com" disabled={loading} className={fieldCls} />
                </div>
              </div>

              <div>
                <label htmlFor="admin-password" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#C6A46A]">Password</label>
                <div className="relative">
                  <Lock size={17} aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-white/40" />
                  <input
                    id="admin-password"
                    type={showPw ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onKeyUp={(e) => setCapsOn(e.getModifierState('CapsLock'))}
                    onBlur={() => setCapsOn(false)}
                    placeholder="Your password"
                    disabled={loading}
                    aria-describedby={capsOn ? 'caps-warning' : undefined}
                    className={fieldCls}
                  />
                  <button type="button" onClick={() => setShowPw((v) => !v)} aria-label={showPw ? 'Hide password' : 'Show password'} aria-pressed={showPw} className="absolute right-1.5 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-white/45 transition hover:bg-white/10 hover:text-white">
                    {showPw ? <EyeOff size={17} aria-hidden /> : <Eye size={17} aria-hidden />}
                  </button>
                </div>
                {capsOn && <p id="caps-warning" role="status" className="mt-2 flex items-center gap-1.5 text-xs text-amber-300"><KeyRound size={13} aria-hidden /> Caps Lock is on</p>}
              </div>

              <button type="submit" disabled={loading} className="group relative inline-flex h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-[#8B2B3F] via-[#681B2D] to-[#8B2B3F] bg-[length:200%_100%] text-[15px] font-semibold text-white shadow-[0_8px_24px_rgba(104,27,45,0.5)] transition-all duration-300 hover:bg-[position:100%_0] hover:shadow-[0_12px_32px_rgba(139,43,63,0.55)] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C6A46A]">
                {loading ? <><Loader2 size={18} className="animate-spin" aria-hidden /> Verifying…</> : <>Sign in to dashboard <ArrowRight size={17} aria-hidden className="transition-transform duration-300 group-hover:translate-x-1" /></>}
              </button>
            </form>
          )}

          <div className="flex items-center justify-center gap-2 border-t border-white/10 bg-black/20 px-6 py-3.5 text-xs text-white/55">
            <ShieldCheck size={14} className="shrink-0 text-[#C6A46A]" aria-hidden />
            Restricted area. Sessions are signed, time-limited and logged.
          </div>
        </div>

        <p className="mt-6 text-center text-sm text-white/55">
          <Link href="/" className="inline-flex items-center gap-1.5 font-medium text-[#C6A46A] transition hover:text-[#E3C88F]"><ArrowLeft size={14} aria-hidden /> Back to storefront</Link>
        </p>
        <p className="mt-2 text-center text-xs text-white/35">Forgot your password? Ask the super admin to reset it.</p>
      </div>

      <style>{`
        @keyframes adminRise { from { opacity: 0; transform: translate3d(0, 22px, 0) scale(0.98); } to { opacity: 1; transform: none; } }
        @keyframes adminFloat { 0%,100% { transform: translate3d(0,0,0); } 50% { transform: translate3d(0,-26px,0); } }
        @keyframes adminGlow { 0%,100% { box-shadow: 0 10px 40px rgba(0,0,0,0.45), 0 0 0 0 rgba(198,164,106,0.35); } 50% { box-shadow: 0 10px 40px rgba(0,0,0,0.45), 0 0 0 12px rgba(198,164,106,0); } }
        @keyframes adminPop { from { opacity: 0; transform: scale(0.4); } to { opacity: 1; transform: scale(1); } }
        @keyframes adminShake { 0%,100% { transform: translateX(0); } 20% { transform: translateX(-7px); } 40% { transform: translateX(6px); } 60% { transform: translateX(-4px); } 80% { transform: translateX(3px); } }
      `}</style>
    </main>
  );
}
