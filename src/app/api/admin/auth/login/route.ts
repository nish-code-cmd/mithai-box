import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getAdminClient } from '@/lib/supabase/admin';
import { AdminLoginSchema } from '@/lib/validation/schemas';
import { createAdminSessionToken, setAdminSessionCookie } from '@/lib/auth/session';
import { getClientIp, isTrustedMutation } from '@/lib/security/request';
import { consumePersistentRateLimit } from '@/lib/security/rate-limit';
import { logAudit } from '@/lib/security/audit';

const devDetail = (m: string) => (process.env.NODE_ENV !== 'production' ? { detail: m } : {});
const GENERIC_ERROR = 'Invalid admin credentials. Please check your email and password.';

export async function POST(request: NextRequest) {
  try {
    if (!isTrustedMutation(request)) {
      return NextResponse.json({ error: 'Cross-origin request blocked' }, { status: 403 });
    }

    const body = await request.json().catch(() => null);
    const parsed = AdminLoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid request' }, { status: 400 });
    }

    const { email, password } = parsed.data;
    const normalizedEmail = email.toLowerCase().trim();

    const limit = await consumePersistentRateLimit({
      namespace: 'admin-login',
      identifier: `${getClientIp(request)}:${normalizedEmail}`,
      limit: 8,
      windowMs: 15 * 60 * 1000,
    });
    if (!limit.allowed) {
      return NextResponse.json(
        { error: 'Too many sign-in attempts. Please try again later.' },
        { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
      );
    }

    // Second limit keyed on the account alone, so an attacker rotating IP addresses still cannot guess endlessly.
    const perAccount = await consumePersistentRateLimit({ namespace: 'admin-login-account', identifier: normalizedEmail, limit: 20, windowMs: 60 * 60 * 1000 });
    if (!perAccount.allowed) {
      return NextResponse.json(
        { error: 'Too many sign-in attempts for this account. Please try again later.' },
        { status: 429, headers: { 'Retry-After': String(perAccount.retryAfterSeconds) } }
      );
    }

    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithPassword({ email: normalizedEmail, password });
    if (error || !data?.user) {
      await logAudit({ action: 'admin.login_failed', entity: 'auth', request, changes: { email: normalizedEmail, reason: 'bad_credentials' } });
      return NextResponse.json({ error: GENERIC_ERROR, ...devDetail(`Supabase Auth said: ${error?.message ?? 'no user'}. Wrong password, or this admin account does not exist yet: run pnpm bootstrap:admin`) }, { status: 401 });
    }

    const { data: profile, error: profileErr } = await getAdminClient()
      .from('profiles')
      .select('role, is_active, name')
      .eq('id', data.user.id)
      .maybeSingle();

    if (!profile || !profile.is_active || !['admin', 'superadmin'].includes(profile.role)) {
      await supabase.auth.signOut();
      // A valid customer (or deactivated admin) tried the admin door: record it, tell them nothing specific.
      await logAudit({ action: 'admin.login_failed', userId: data.user.id, entity: 'auth', request, changes: { email: normalizedEmail, reason: 'not_an_admin' } });
      return NextResponse.json({ error: GENERIC_ERROR, ...devDetail(profileErr ? `Could not read profiles: ${profileErr.message}. Run the SQL migrations (pnpm run diagnose)` : !profile ? 'Login worked but there is no profiles row for this user. Run pnpm bootstrap:admin' : `This account is role "${profile.role}"${profile.is_active ? '' : ' and deactivated'}; it must be an active admin/superadmin. Run pnpm bootstrap:admin`) }, { status: 401 });
    }

    const admin = {
      id: data.user.id,
      name: profile.name || 'Admin',
      email: normalizedEmail,
      role: profile.role as 'admin' | 'superadmin',
    };
    await setAdminSessionCookie(await createAdminSessionToken(admin));
    await logAudit({ action: 'admin.login', userId: admin.id, entity: 'auth', request, changes: { email: admin.email, role: admin.role } });
    return NextResponse.json({ success: true, admin });
  } catch (err) {
    console.error('[Admin Login] Error:', err);
    return NextResponse.json({ error: 'Sign-in failed. Please try again.', ...devDetail(err instanceof Error ? `${err.message} (check .env.local, then run pnpm run diagnose)` : 'unknown error') }, { status: 500 });
  }
}
