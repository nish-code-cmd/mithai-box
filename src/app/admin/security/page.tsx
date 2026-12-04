import React from 'react';
import { getAdminSession } from '@/lib/auth/session';
import { getAdminClient } from '@/lib/supabase/admin';
import SignOutEverywhere from '@/components/admin/SignOutEverywhere';
import { CheckCircle2, ShieldAlert, ShieldCheck, UserCog } from 'lucide-react';

export const dynamic = 'force-dynamic';

const LABELS: Record<string, string> = {
  'admin.login': 'Admin signed in',
  'admin.login_failed': 'Failed admin sign-in',
  'admin.logout': 'Admin signed out',
  'admin.password_changed': 'Admin password changed',
  'admin.sessions_revoked': 'Signed out all other devices',
  'settings.updated': 'Website settings changed',
  'user.password_changed': 'Customer changed password',
};

const daysAgoIso = (d: number) => new Date(Date.now() - d * 86400_000).toISOString();
const when = (iso: string) => new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export default async function AdminSecurityPage() {
  const session = await getAdminSession();
  const me = session!.admin;
  const db = getAdminClient();
  const since = daysAgoIso(7);

  const [logsRes, adminsRes, failedRes] = await Promise.all([
    db.from('audit_logs').select('id, action, entity_id, ip_address, changes, created_at, user_id').order('created_at', { ascending: false }).limit(40),
    db.from('profiles').select('id, name, email, role, is_active, created_at').in('role', ['admin', 'superadmin']).order('created_at'),
    db.from('audit_logs').select('id', { count: 'exact', head: true }).eq('action', 'admin.login_failed').gte('created_at', since),
  ]);
  const logsMissing = !!logsRes.error;
  const logs = logsRes.data ?? [];
  const admins = adminsRes.data ?? [];
  const failed = failedRes.count ?? 0;
  const names = new Map(admins.map((a: any) => [a.id, a.name || a.email]));

  const checks = [
    { ok: process.env.NODE_ENV === 'production', text: 'Secure (HTTPS-only) session cookie' },
    { ok: (process.env.ADMIN_SESSION_SECRET ?? '').length >= 32, text: 'Dedicated admin session secret (32+ characters)' },
    { ok: !logsMissing, text: 'Activity log is recording (security migration applied)' },
    { ok: admins.filter((a: any) => a.is_active).length <= 3, text: 'Few active admin accounts (fewer people, less risk)' },
  ];

  return (
    <div className="mx-auto w-full max-w-5xl space-y-5 p-4 sm:space-y-6 sm:p-6 lg:p-10">
      <div>
        <h1 className="font-display text-3xl font-bold text-[#24211F]">Security</h1>
        <p className="mt-1 text-xs text-stone-500">Who has admin access, recent sign-ins and changes, and session controls</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#EDE4D6] bg-white p-5 shadow-sm"><p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">Admin accounts</p><p className="mt-1 font-display text-2xl font-bold">{admins.filter((a: any) => a.is_active).length}</p></div>
        <div className="rounded-2xl border border-[#EDE4D6] bg-white p-5 shadow-sm"><p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">Failed sign-ins (7 days)</p><p className={`mt-1 font-display text-2xl font-bold ${failed > 10 ? 'text-rose-700' : ''}`}>{logsMissing ? '—' : failed}</p></div>
        <div className="rounded-2xl border border-[#EDE4D6] bg-white p-5 shadow-sm"><p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">Signed in as</p><p className="mt-1 truncate text-sm font-bold">{me.email}</p><p className="text-[11px] text-stone-400">{me.role === 'superadmin' ? 'Super Admin' : 'Admin'}</p></div>
      </div>

      <section className="rounded-2xl border border-[#EDE4D6] bg-white p-4 shadow-sm sm:p-6">
        <h2 className="mb-3 flex items-center gap-2 font-display text-lg font-bold"><ShieldCheck size={18} className="text-[#681C2D]" /> Health check</h2>
        <ul className="space-y-2">
          {checks.map((c) => (
            <li key={c.text} className="flex items-start gap-2 text-sm">
              {c.ok ? <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-600" /> : <ShieldAlert size={16} className="mt-0.5 shrink-0 text-amber-600" />}
              <span className={c.ok ? 'text-stone-700' : 'text-amber-800'}>{c.text}</span>
            </li>
          ))}
        </ul>
        {logsMissing && <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">The activity log table or the session-control column is missing. Run <code>supabase/migrations/20261205_security_hardening.sql</code> in the Supabase SQL editor.</p>}
        <div className="mt-4 border-t border-[#EDE4D6] pt-4"><SignOutEverywhere /></div>
      </section>

      <section className="rounded-2xl border border-[#EDE4D6] bg-white p-4 shadow-sm sm:p-6">
        <h2 className="mb-3 flex items-center gap-2 font-display text-lg font-bold"><UserCog size={18} className="text-[#681C2D]" /> Admin accounts</h2>
        <ul className="divide-y divide-[#EDE4D6]">
          {admins.map((a: any) => (
            <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
              <div className="min-w-0"><p className="truncate font-semibold text-stone-800">{a.name || '—'}{a.id === me.id && <span className="ml-2 text-[10px] font-bold text-[#681C2D]">YOU</span>}</p><p className="truncate text-xs text-stone-500">{a.email}</p></div>
              <div className="flex items-center gap-2 text-[10px] font-bold uppercase"><span className="rounded-full bg-stone-100 px-2 py-0.5 text-stone-600">{a.role === 'superadmin' ? 'Super Admin' : 'Admin'}</span><span className={`rounded-full px-2 py-0.5 ${a.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>{a.is_active ? 'Active' : 'Disabled'}</span></div>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[11px] text-stone-400">Customers can never open the admin panel: an account must have an admin role in the database. New admins are created with <code>pnpm bootstrap:admin</code>.</p>
      </section>

      <section className="rounded-2xl border border-[#EDE4D6] bg-white p-4 shadow-sm sm:p-6">
        <h2 className="mb-3 font-display text-lg font-bold">Recent activity</h2>
        {logs.length ? (
          <ul className="divide-y divide-[#EDE4D6]">
            {logs.map((l: any) => (
              <li key={l.id} className="flex flex-wrap items-start justify-between gap-2 py-2.5 text-xs">
                <div className="min-w-0">
                  <p className={`font-semibold ${l.action === 'admin.login_failed' ? 'text-rose-700' : 'text-stone-800'}`}>{LABELS[l.action] ?? l.action}</p>
                  <p className="truncate text-stone-500">{(l.user_id && names.get(l.user_id)) || (l.changes as any)?.email || '—'}{l.entity_id && l.action === 'settings.updated' ? ` · ${l.entity_id}` : ''}{(l.changes as any)?.reason === 'not_an_admin' ? ' · a non-admin account tried the admin page' : ''}</p>
                </div>
                <div className="text-right text-stone-400"><p>{when(l.created_at)}</p>{l.ip_address && <p className="font-mono text-[10px]">{l.ip_address}</p>}</div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="py-6 text-center text-xs text-stone-400">{logsMissing ? 'Activity log is not set up yet.' : 'No activity recorded yet.'}</p>
        )}
      </section>
    </div>
  );
}
