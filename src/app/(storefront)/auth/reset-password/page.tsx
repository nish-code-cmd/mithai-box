'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createBrowserClient } from '@supabase/ssr';
import { Lock, Eye, EyeOff, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { AuthShell } from '@/components/auth/AuthShell';

export default function ResetPasswordPage() {
  const router = useRouter();
  const [hasSession, setHasSession] = useState<boolean | null>(null);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const client = () => createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);

  useEffect(() => {
    client().auth.getSession().then(({ data }) => setHasSession(!!data.session)).catch(() => setHasSession(false));
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    if (password.length < 8) return setError('Password must be at least 8 characters.');
    if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return setError('Password must include at least one letter and one number.');
    if (password !== confirm) return setError('Passwords do not match.');
    setLoading(true); setError('');
    try {
      const supabase = client();
      const { error: err } = await supabase.auth.updateUser({ password });
      if (err) throw err;
      await supabase.auth.signOut();
      setDone(true);
      setTimeout(() => router.push('/auth/login'), 2200);
    } catch (err: any) {
      setError(err?.message || 'Could not update your password. Please request a new link.');
      setLoading(false);
    }
  }

  const field = 'h-12 w-full rounded-lg border border-[#DDD5C8] bg-white pl-11 pr-11 text-[15px] outline-none transition focus:border-[#681B2D] focus:ring-2 focus:ring-[#681B2D]/15';

  return (
    <AuthShell>
      {done ? (
        <div role="status" className="py-4 text-center">
          <CheckCircle2 size={44} className="mx-auto text-emerald-600" aria-hidden />
          <h1 className="mt-4 font-display text-2xl font-bold text-[#24201F]">Password updated</h1>
          <p className="mt-1 text-sm text-[#6B6663]">Taking you to sign in…</p>
        </div>
      ) : hasSession === false ? (
        <div className="text-center">
          <AlertCircle size={40} className="mx-auto text-amber-600" aria-hidden />
          <h1 className="mt-3 font-display text-2xl font-bold text-[#24201F]">Link expired</h1>
          <p className="mt-2 text-sm leading-relaxed text-[#6B6663]">This reset link is invalid, already used, or has expired. Request a new one to continue.</p>
          <Link href="/forgot-password" className="mt-6 inline-flex h-12 w-full items-center justify-center rounded-lg bg-[#681B2D] text-[15px] font-semibold text-white hover:bg-[#4A1020]">Request a new link</Link>
        </div>
      ) : (
        <form onSubmit={submit} noValidate>
          <h1 className="font-display text-2xl font-bold text-[#24201F]">Choose a new password</h1>
          <p className="mt-1.5 text-sm text-[#6B6663]">Use at least 8 characters with a letter and a number.</p>
          {error && <div role="alert" className="mt-5 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"><AlertCircle size={17} className="mt-0.5 shrink-0" aria-hidden /><span>{error}</span></div>}
          <div className="mt-6 space-y-4">
            <div>
              <label htmlFor="rp-pw" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#4A4543]">New password</label>
              <div className="relative">
                <Lock size={17} aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#8C8885]" />
                <input id="rp-pw" type={show ? 'text' : 'password'} autoComplete="new-password" required value={password} onChange={(e) => setPassword(e.target.value)} disabled={loading || hasSession === null} className={field} />
                <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show} className="absolute right-1.5 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-[#8C8885] hover:bg-stone-100 hover:text-[#681B2D]">{show ? <EyeOff size={17} aria-hidden /> : <Eye size={17} aria-hidden />}</button>
              </div>
            </div>
            <div>
              <label htmlFor="rp-cf" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#4A4543]">Confirm password</label>
              <div className="relative">
                <Lock size={17} aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#8C8885]" />
                <input id="rp-cf" type={show ? 'text' : 'password'} autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} disabled={loading || hasSession === null} className={field} />
              </div>
            </div>
          </div>
          <button type="submit" disabled={loading || hasSession === null} className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#681B2D] text-[15px] font-semibold text-white transition hover:bg-[#4A1020] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70">
            {loading ? <><Loader2 size={18} className="animate-spin" aria-hidden /> Updating…</> : 'Update password'}
          </button>
        </form>
      )}
    </AuthShell>
  );
}
