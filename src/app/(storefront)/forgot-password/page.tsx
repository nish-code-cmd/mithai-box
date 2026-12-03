'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, Mail, Loader2, CheckCircle2, AlertCircle, Copy, Check } from 'lucide-react';
import { AuthShell } from '@/components/auth/AuthShell';

function ForgotForm() {
  const sp = useSearchParams();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState(sp.get('error') === 'link_expired' ? 'That reset link is invalid or has expired. Request a new one below.' : '');
  const [devLink, setDevLink] = useState('');
  const [devNote, setDevNote] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  async function request(e?: React.FormEvent) {
    e?.preventDefault();
    if (loading || cooldown > 0) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setError('Please enter a valid email address.'); return; }
    setLoading(true); setError('');
    try {
      const r = await fetch('/api/auth/forgot-password', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: email.trim() }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || 'Could not send the reset email. Please try again.');
      setSent(true); setCooldown(60); setDevLink(d.devLink ?? ''); setDevNote(d.devNote ?? '');
    } catch (err: any) {
      setError(err?.message || 'Could not send the reset email. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell>
      <Link href="/auth/login" className="mb-6 inline-flex items-center gap-1.5 text-sm text-[#6B6663] transition hover:text-[#681B2D]"><ArrowLeft size={15} aria-hidden /> Back to sign in</Link>
      {sent ? (
        <div role="status">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50"><CheckCircle2 size={30} className="text-emerald-600" aria-hidden /></div>
          <h1 className="text-center font-display text-2xl font-bold text-[#24201F]">Check your inbox</h1>
          <p className="mt-2 text-center text-sm leading-relaxed text-[#6B6663]">If an account exists for <strong className="text-[#24201F]">{email.trim()}</strong>, we have sent a link to reset your password. It works once and expires in 1 hour. Check spam if you do not see it.</p>
          {devLink && (
            <div className="mt-5 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
              <p className="font-semibold">Local development: {devNote}</p>
              <div className="mt-3 flex gap-2">
                <a href={devLink} className="inline-flex h-10 flex-1 items-center justify-center rounded-lg bg-[#681B2D] px-4 text-sm font-semibold text-white hover:bg-[#4A1020]">Open reset link</a>
                <button type="button" aria-label="Copy reset link" onClick={() => { navigator.clipboard?.writeText(devLink); setCopied(true); setTimeout(() => setCopied(false), 1500); }} className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-amber-300 bg-white hover:bg-amber-100">{copied ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />}</button>
              </div>
            </div>
          )}
          <button type="button" onClick={() => request()} disabled={cooldown > 0 || loading} className="mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-[#DDD5C8] text-sm font-semibold text-[#24201F] transition hover:bg-[#FAF7EF] disabled:cursor-not-allowed disabled:opacity-60">
            {loading ? <Loader2 size={16} className="animate-spin" aria-hidden /> : null}{cooldown > 0 ? `Resend email in ${cooldown}s` : 'Resend email'}
          </button>
          <button type="button" onClick={() => { setSent(false); setDevLink(''); }} className="mt-3 w-full text-center text-sm font-medium text-[#681B2D] hover:underline">Use a different email</button>
        </div>
      ) : (
        <form onSubmit={request} noValidate>
          <h1 className="font-display text-2xl font-bold text-[#24201F]">Forgot your password?</h1>
          <p className="mt-1.5 text-sm leading-relaxed text-[#6B6663]">Enter the email you signed up with and we will send you a link to choose a new password.</p>
          {error && <div role="alert" className="mt-5 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"><AlertCircle size={17} className="mt-0.5 shrink-0" aria-hidden /><span>{error}</span></div>}
          <label htmlFor="fp-email" className="mb-1.5 mt-6 block text-xs font-semibold uppercase tracking-wide text-[#4A4543]">Email address</label>
          <div className="relative">
            <Mail size={17} aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#8C8885]" />
            <input id="fp-email" type="email" inputMode="email" autoComplete="email" required autoFocus value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" disabled={loading} className="h-12 w-full rounded-lg border border-[#DDD5C8] bg-white pl-11 pr-4 text-[15px] outline-none transition focus:border-[#681B2D] focus:ring-2 focus:ring-[#681B2D]/15" />
          </div>
          <button type="submit" disabled={loading} className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#681B2D] text-[15px] font-semibold text-white transition hover:bg-[#4A1020] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70">
            {loading ? <><Loader2 size={18} className="animate-spin" aria-hidden /> Sending…</> : 'Send reset link'}
          </button>
        </form>
      )}
    </AuthShell>
  );
}

export default function ForgotPasswordPage() {
  return <Suspense fallback={<div className="min-h-[60vh] bg-[#FAF7EF]" aria-busy="true" />}><ForgotForm /></Suspense>;
}
