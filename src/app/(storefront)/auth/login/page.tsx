'use client';

import React, { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { createBrowserClient } from '@supabase/ssr';
import { Mail, Lock, User, Phone, Eye, EyeOff, ArrowRight, AlertCircle, CheckCircle2, Loader2, Check } from 'lucide-react';
import { BUSINESS } from '@/lib/constants';

type Mode = 'login' | 'signup';

const input =
  'h-12 w-full rounded-lg border border-[#DDD5C8] bg-white pl-11 pr-11 text-[15px] text-[#24201F] outline-none transition placeholder:text-[#9A948F] focus:border-[#681B2D] focus:ring-2 focus:ring-[#681B2D]/15 disabled:bg-stone-50';
const label = 'mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#4A4543]';

function strength(pw: string) {
  let s = 0;
  if (pw.length >= 8) s++;
  if (pw.length >= 12) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/\d/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  if (s <= 1) return { s, text: 'Weak', color: 'bg-rose-500' };
  if (s <= 3) return { s, text: 'Fair', color: 'bg-amber-500' };
  return { s, text: 'Strong', color: 'bg-emerald-600' };
}

function Field({ id, label: l, icon: Icon, children }: { id: string; label: string; icon: React.ElementType; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className={label}>{l}</label>
      <div className="relative">
        <Icon size={17} aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#8C8885]" />
        {children}
      </div>
    </div>
  );
}

function PasswordToggle({ shown, onToggle, name }: { shown: boolean; onToggle: () => void; name: string }) {
  return (
    <button type="button" onClick={onToggle} aria-label={shown ? `Hide ${name}` : `Show ${name}`} aria-pressed={shown} className="absolute right-1.5 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-[#8C8885] transition hover:bg-stone-100 hover:text-[#681B2D]">
      {shown ? <EyeOff size={17} aria-hidden /> : <Eye size={17} aria-hidden />}
    </button>
  );
}

function AuthForm() {
  const sp = useSearchParams();
  const rawReturn = sp.get('returnUrl') ?? '';
  const returnUrl = rawReturn.startsWith('/') && !rawReturn.startsWith('//') && !rawReturn.startsWith('/\\') ? rawReturn : '/account';
  const [mode, setMode] = useState<Mode>(sp.get('mode') === 'signup' ? 'signup' : 'login');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);

  const [name, setName] = useState('');
  const [sEmail, setSEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [sPw, setSPw] = useState('');
  const [sConfirm, setSConfirm] = useState('');
  const [showSPw, setShowSPw] = useState(false);
  const [terms, setTerms] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [done, setDone] = useState('');
  const alertRef = useRef<HTMLDivElement>(null);

  // Keep the tab in sync if the URL changes (e.g. header link → ?mode=signup)
  useEffect(() => { setMode(sp.get('mode') === 'signup' ? 'signup' : 'login'); }, [sp]);
  useEffect(() => { if (error) alertRef.current?.focus(); }, [error]);

  const switchMode = (m: Mode) => {
    if (m === mode) return;
    setError(''); setNotice(''); setMode(m);
    window.history.replaceState(null, '', m === 'signup' ? `?mode=signup${rawReturn ? `&returnUrl=${encodeURIComponent(rawReturn)}` : ''}` : rawReturn ? `?returnUrl=${encodeURIComponent(rawReturn)}` : window.location.pathname);
  };

  const browser = () => createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);
  const go = () => { setTimeout(() => window.location.assign(returnUrl), 500); };

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    if (!email.trim() || !password) { setError('Please enter your email and password.'); return; }
    setLoading(true); setError(''); setNotice('');
    try {
      const { data, error: err } = await browser().auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
      if (err) {
        if (/invalid login credentials/i.test(err.message)) throw new Error('Incorrect email or password.');
        if (/email not confirmed/i.test(err.message)) throw new Error('Please verify your email before signing in.');
        throw new Error(err.message);
      }
      const n = data.user?.user_metadata?.full_name || data.user?.email?.split('@')[0] || 'there';
      setDone(`Welcome back, ${n}!`);
      go();
    } catch (err: any) {
      setError(err?.message || 'Sign-in failed. Please try again.');
      setLoading(false);
    }
  }

  async function handleSignUp(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    if (name.trim().length < 2) return setError('Please enter your full name.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(sEmail.trim())) return setError('Please enter a valid email address.');
    if (phone.trim() && !/^[+\d][\d\s-]{6,17}$/.test(phone.trim())) return setError('Please enter a valid phone number.');
    if (sPw.length < 8) return setError('Password must be at least 8 characters long.');
    if (!/[A-Za-z]/.test(sPw) || !/\d/.test(sPw)) return setError('Password must include at least one letter and one number.');
    if (sPw !== sConfirm) return setError('Passwords do not match.');
    if (!terms) return setError('Please accept the Terms & Conditions and Privacy Policy.');

    setLoading(true); setError(''); setNotice('');
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), email: sEmail.trim().toLowerCase(), phone: phone.trim() || undefined, password: sPw }),
      });
      const result = await res.json().catch(() => ({}));
      if (!res.ok || result.success === false) {
        if (res.status === 409) {
          setEmail(sEmail.trim().toLowerCase());
          setMode('login');
          setNotice('An account with this email already exists. Please sign in.');
          setLoading(false);
          return;
        }
        throw new Error([result.error || 'Could not create your account. Please try again.', result.detail && `[dev] ${result.detail}`].filter(Boolean).join(' — '));
      }
      const { error: signInErr } = await browser().auth.signInWithPassword({ email: sEmail.trim().toLowerCase(), password: sPw });
      if (signInErr) {
        setEmail(sEmail.trim().toLowerCase());
        setMode('login');
        setNotice('Your account was created. Please sign in to continue.');
        setLoading(false);
        return;
      }
      setDone(`Welcome to ${BUSINESS.brand}, ${name.trim().split(' ')[0]}!`);
      go();
    } catch (err: any) {
      setError(err?.message || 'Account creation failed. Please try again.');
      setLoading(false);
    }
  }

  const st = strength(sPw);
  const tab = (m: Mode) => `flex-1 rounded-md py-2.5 text-sm font-semibold transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#681B2D] ${mode === m ? 'bg-white text-[#681B2D] shadow-sm' : 'text-[#6B6663] hover:text-[#24201F]'}`;

  return (
    <div className="bg-[#FAF7EF] px-4 py-8 sm:px-6 sm:py-12 lg:py-16">
      <div className="mx-auto grid max-w-5xl overflow-hidden rounded-2xl border border-[#EDE4D6] bg-white shadow-[0_18px_50px_rgba(36,32,31,0.10)] lg:grid-cols-[1fr_1.05fr]">
        {/* Brand panel (desktop) */}
        <aside className="relative hidden min-h-[560px] flex-col justify-between overflow-hidden bg-[#4A1020] p-10 text-[#FAF7EF] lg:flex">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/brand/hero-showcase-800.webp" alt="" width={800} height={597} className="absolute inset-0 h-full w-full object-cover opacity-40" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#4A1020] via-[#4A1020]/70 to-[#681B2D]/60" aria-hidden />
          <div className="relative">
            <p className="font-display text-3xl font-bold leading-tight">{BUSINESS.brand}</p>
            <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#C6A46A]">by Ajay Packers · 40+ years</p>
          </div>
          <div className="relative">
            <blockquote className="font-display text-2xl italic leading-snug">“{BUSINESS.tagline}”</blockquote>
            <ul className="mt-6 space-y-2.5 text-sm text-[#EDE4D6]">
              {['Direct from our Mirzapur factory', 'Bulk slabs and custom branding', 'Track every order from your account'].map((t) => (
                <li key={t} className="flex items-center gap-2.5"><Check size={16} className="shrink-0 text-[#C6A46A]" aria-hidden />{t}</li>
              ))}
            </ul>
          </div>
        </aside>

        {/* Form panel */}
        <div className="p-6 sm:p-10">
          <div className="mb-6 text-center lg:hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/brand/logo-mark.webp" alt="" width={56} height={56} className="mx-auto h-14 w-14 object-contain" />
          </div>

          <div role="tablist" aria-label="Sign in or create an account" className="flex gap-1 rounded-lg bg-[#F3EEE3] p-1">
            <button role="tab" id="tab-login" aria-selected={mode === 'login'} aria-controls="panel-auth" type="button" onClick={() => switchMode('login')} className={tab('login')}>Sign In</button>
            <button role="tab" id="tab-signup" aria-selected={mode === 'signup'} aria-controls="panel-auth" type="button" onClick={() => switchMode('signup')} className={tab('signup')}>Create Account</button>
          </div>

          <div id="panel-auth" role="tabpanel" aria-labelledby={mode === 'login' ? 'tab-login' : 'tab-signup'} className="mt-7">
            {done ? (
              <div role="status" className="py-10 text-center">
                <CheckCircle2 size={44} className="mx-auto text-emerald-600" aria-hidden />
                <p className="mt-4 font-display text-2xl font-bold text-[#24201F]">{done}</p>
                <p className="mt-1 flex items-center justify-center gap-2 text-sm text-[#6B6663]"><Loader2 size={15} className="animate-spin" aria-hidden /> Taking you to your account…</p>
              </div>
            ) : (
              <>
                <h1 className="font-display text-3xl font-bold text-[#24201F]">{mode === 'login' ? 'Welcome back' : 'Create your account'}</h1>
                <p className="mt-1 text-sm text-[#6B6663]">{mode === 'login' ? `Sign in to your ${BUSINESS.brand} account.` : 'Track orders, save favourites and reorder faster.'}</p>

                {sp.get('loggedOut') === '1' && (
                  <p role="status" className="mt-4 rounded-lg bg-emerald-50 px-3 py-2.5 text-sm font-medium text-emerald-800">You have been signed out safely.</p>
                )}

                <div aria-live="assertive">
                  {error && (
                    <div ref={alertRef} tabIndex={-1} role="alert" className="mt-5 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 outline-none">
                      <AlertCircle size={17} className="mt-0.5 shrink-0" aria-hidden /><span>{error}</span>
                    </div>
                  )}
                  {notice && !error && (
                    <div role="status" className="mt-5 flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                      <AlertCircle size={17} className="mt-0.5 shrink-0" aria-hidden /><span>{notice}</span>
                    </div>
                  )}
                </div>

                {mode === 'login' ? (
                  <form onSubmit={handleSignIn} className="mt-6 space-y-5" noValidate>
                    <Field id="login-email" label="Email address" icon={Mail}>
                      <input id="login-email" type="email" inputMode="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" disabled={loading} className={input} />
                    </Field>
                    <div>
                      <div className="mb-1.5 flex items-center justify-between">
                        <label htmlFor="login-password" className="text-xs font-semibold uppercase tracking-wide text-[#4A4543]">Password</label>
                        <Link href="/forgot-password" className="text-xs font-semibold text-[#681B2D] hover:underline">Forgot password?</Link>
                      </div>
                      <div className="relative">
                        <Lock size={17} aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#8C8885]" />
                        <input id="login-password" type={showPw ? 'text' : 'password'} autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Your password" disabled={loading} className={input} />
                        <PasswordToggle shown={showPw} onToggle={() => setShowPw((v) => !v)} name="password" />
                      </div>
                    </div>
                    <button type="submit" disabled={loading} className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#681B2D] text-[15px] font-semibold text-white transition hover:bg-[#4A1020] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70">
                      {loading ? <><Loader2 size={18} className="animate-spin" aria-hidden /> Signing in…</> : <>Sign In <ArrowRight size={17} aria-hidden /></>}
                    </button>
                    <p className="text-center text-sm text-[#6B6663]">New here? <button type="button" onClick={() => switchMode('signup')} className="font-semibold text-[#681B2D] hover:underline">Create a free account</button></p>
                  </form>
                ) : (
                  <form onSubmit={handleSignUp} className="mt-6 space-y-4" noValidate>
                    <Field id="su-name" label="Full name" icon={User}>
                      <input id="su-name" autoComplete="name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Your full name" disabled={loading} className={input} />
                    </Field>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field id="su-email" label="Email address" icon={Mail}>
                        <input id="su-email" type="email" inputMode="email" autoComplete="email" required value={sEmail} onChange={(e) => setSEmail(e.target.value)} placeholder="Email" disabled={loading} className={input} />
                      </Field>
                      <Field id="su-phone" label="Phone (optional)" icon={Phone}>
                        <input id="su-phone" type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98765 43210" disabled={loading} className={input} />
                      </Field>
                    </div>
                    <div>
                      <label htmlFor="su-password" className={label}>Password</label>
                      <div className="relative">
                        <Lock size={17} aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#8C8885]" />
                        <input id="su-password" type={showSPw ? 'text' : 'password'} autoComplete="new-password" required value={sPw} onChange={(e) => setSPw(e.target.value)} placeholder="8+ characters, letter and number" aria-describedby="pw-help" disabled={loading} className={input} />
                        <PasswordToggle shown={showSPw} onToggle={() => setShowSPw((v) => !v)} name="password" />
                      </div>
                      {sPw && (
                        <div id="pw-help" className="mt-2 flex items-center gap-2" aria-live="polite">
                          <div className="flex flex-1 gap-1" aria-hidden>{[1, 2, 3, 4, 5].map((i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= st.s ? st.color : 'bg-stone-200'}`} />)}</div>
                          <span className="text-xs font-medium text-[#6B6663]">{st.text}</span>
                        </div>
                      )}
                    </div>
                    <Field id="su-confirm" label="Confirm password" icon={Lock}>
                      <input id="su-confirm" type={showSPw ? 'text' : 'password'} autoComplete="new-password" required value={sConfirm} onChange={(e) => setSConfirm(e.target.value)} placeholder="Re-enter your password" disabled={loading} aria-invalid={!!sConfirm && sConfirm !== sPw} className={input} />
                    </Field>
                    <label className="flex cursor-pointer items-start gap-2.5 text-sm text-[#4A4543]">
                      <input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} disabled={loading} className="mt-0.5 h-4 w-4 shrink-0 accent-[#681B2D]" />
                      <span>I agree to the <Link href="/terms" target="_blank" className="font-semibold text-[#681B2D] underline-offset-2 hover:underline">Terms &amp; Conditions</Link> and <Link href="/privacy-policy" target="_blank" className="font-semibold text-[#681B2D] underline-offset-2 hover:underline">Privacy Policy</Link>.</span>
                    </label>
                    <button type="submit" disabled={loading} className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#681B2D] text-[15px] font-semibold text-white transition hover:bg-[#4A1020] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70">
                      {loading ? <><Loader2 size={18} className="animate-spin" aria-hidden /> Creating account…</> : <>Create Account <ArrowRight size={17} aria-hidden /></>}
                    </button>
                    <p className="text-center text-sm text-[#6B6663]">Already have an account? <button type="button" onClick={() => switchMode('login')} className="font-semibold text-[#681B2D] hover:underline">Sign in</button></p>
                  </form>
                )}
              </>
            )}
          </div>
        </div>
      </div>
      <p className="mt-6 text-center text-xs text-[#77716D]"><Link href="/" className="hover:text-[#681B2D]">← Back to store</Link><span aria-hidden className="mx-2">·</span><Link href="/admin/login" className="hover:text-[#681B2D]">Admin / staff sign in</Link></p>
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense fallback={<div className="min-h-[60vh] bg-[#FAF7EF]" aria-busy="true" />}>
      <AuthForm />
    </Suspense>
  );
}
