import { NextRequest } from 'next/server';
import { guardAdmin } from '@/lib/auth/admin-guard';
import { getAdminClient } from '@/lib/supabase/admin';
import { createAdminSessionToken, setAdminSessionCookie } from '@/lib/auth/session';
import { logAudit } from '@/lib/security/audit';
import { fail, ok } from '@/lib/api';

/** POST /api/admin/account/sessions — "sign out everywhere": revokes every admin session issued before now except this one. */
export async function POST(request: NextRequest) {
  const g = await guardAdmin(request);
  if (!g.ok) return g.response;
  const { error } = await getAdminClient().from('profiles').update({ sessions_valid_after: new Date().toISOString() }).eq('id', g.admin.id);
  if (error) {
    return fail(/sessions_valid_after/.test(error.message) ? 'Run the security SQL migration first (supabase/migrations/20261205_security_hardening.sql).' : 'Could not sign out other devices', 500);
  }
  await setAdminSessionCookie(await createAdminSessionToken({ id: g.admin.id, email: g.admin.email, name: g.admin.name, role: g.admin.role }));
  await logAudit({ action: 'admin.sessions_revoked', userId: g.admin.id, entity: 'profile', entityId: g.admin.id, request });
  return ok({ revoked: true });
}
