import { cookies } from 'next/headers';
import { createHash } from 'crypto';
import { createClient } from '@/lib/supabase/server';
import { getAdminClient } from '@/lib/supabase/admin';
import { signAdminToken, verifyAdminToken } from './admin-token';

const ADMIN_SESSION_TTL_SECONDS = parseInt(process.env.ADMIN_SESSION_TTL_SECONDS ?? '28800', 10);
export const ADMIN_COOKIE_NAME = 'mb_admin_session';
const ADMIN_MARKER_COOKIE = 'mb_is_admin';

export interface IUser {
  _id: string;
  id: string;
  name?: string;
  email: string;
  phone?: string;
  role?: string;
  isActive: boolean;
}

export interface IAdminUser {
  _id: string;
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'superadmin';
  isActive: boolean;
}

/** HMAC key: ADMIN_SESSION_SECRET if set (>=32 chars), else derived from the server-only service key. */
function adminSecret(): Buffer {
  const explicit = process.env.ADMIN_SESSION_SECRET;
  if (explicit && explicit.length >= 32) return Buffer.from(explicit, 'utf8');
  const base = process.env.SUPABASE_SECRET_KEY;
  if (!base) throw new Error('ADMIN_SESSION_SECRET or SUPABASE_SECRET_KEY must be configured');
  return createHash('sha256').update(`mb-admin-session:${base}`).digest();
}

// ============================================================
// CUSTOMER SESSION (Supabase Auth cookies)
// ============================================================

export async function getCustomerSession(): Promise<{ sessionId: string; user: IUser } | null> {
  try {
    const supabase = await createClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) return null;

    const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle();
    if (profile && profile.is_active === false) return null;

    return {
      sessionId: user.id,
      user: {
        _id: user.id,
        id: user.id,
        email: user.email || '',
        name: profile?.name || user.user_metadata?.full_name || user.user_metadata?.name || 'Customer',
        phone: profile?.phone || user.phone || undefined,
        role: profile?.role || 'customer',
        isActive: profile ? profile.is_active !== false : true,
      },
    };
  } catch {
    return null;
  }
}

export async function requireCustomerAuth() {
  const session = await getCustomerSession();
  if (!session) throw new Error('UNAUTHORIZED');
  return session;
}

// ============================================================
// ADMIN SESSION (HMAC-signed cookie + live profile check)
// ============================================================

export async function createAdminSessionToken(admin: { id: string; email: string; name: string; role: 'admin' | 'superadmin' }): Promise<string> {
  return signAdminToken(
    {
      sub: admin.id,
      email: admin.email,
      name: admin.name,
      role: admin.role,
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + ADMIN_SESSION_TTL_SECONDS,
    },
    adminSecret()
  );
}

export async function setAdminSessionCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: ADMIN_SESSION_TTL_SECONDS,
    path: '/',
  });
  // Non-sensitive marker so the public site can show a "Back to Admin" shortcut. It grants nothing: /admin still needs the signed session above.
  cookieStore.set(ADMIN_MARKER_COOKIE, '1', {
    httpOnly: false,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: ADMIN_SESSION_TTL_SECONDS,
    path: '/',
  });
}

export async function clearAdminSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_COOKIE_NAME);
  cookieStore.delete(ADMIN_MARKER_COOKIE);
}

/**
 * Returns the verified admin session, or null. The signed cookie is verified (HMAC + expiry) and the
 * profile is re-checked so deactivated or demoted admins lose access immediately.
 */
export async function getAdminSession(): Promise<{ sessionId: string; admin: IAdminUser } | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
    const payload = verifyAdminToken(token, adminSecret());
    if (!payload) return null;

    const { data: profile } = await getAdminClient()
      .from('profiles')
      .select('id, name, email, role, is_active')
      .eq('id', payload.sub)
      .maybeSingle();

    if (!profile || !profile.is_active || !['admin', 'superadmin'].includes(profile.role)) return null;

    // "Sign out everywhere" / password change revoke every session issued before this moment.
    // Tolerates a database that has not run the security migration yet (column missing => no revocation check).
    const { data: rev, error: revErr } = await getAdminClient().from('profiles').select('sessions_valid_after').eq('id', payload.sub).maybeSingle();
    if (!revErr && rev?.sessions_valid_after) {
      const validAfter = Math.floor(new Date(rev.sessions_valid_after).getTime() / 1000);
      if (!payload.iat || payload.iat < validAfter) return null;
    }

    return {
      sessionId: payload.sub,
      admin: {
        _id: profile.id,
        id: profile.id,
        name: profile.name || payload.name || 'Admin',
        email: profile.email || payload.email,
        role: profile.role as 'admin' | 'superadmin',
        isActive: true,
      },
    };
  } catch {
    return null;
  }
}

export async function revokeAdminSession(): Promise<void> {
  await clearAdminSessionCookie();
}

/** Throws 'UNAUTHORIZED' / 'FORBIDDEN'. Prefer guardAdmin() in route handlers. */
export async function requireAdminAuth(requiredRoles?: string[]) {
  const session = await getAdminSession();
  if (!session) throw new Error('UNAUTHORIZED');
  if (requiredRoles && requiredRoles.length > 0 && !requiredRoles.includes(session.admin.role)) {
    throw new Error('FORBIDDEN');
  }
  return session;
}
