import { NextRequest } from 'next/server';
import { z } from 'zod';
import { createClient } from '@supabase/supabase-js';
import { guardAdmin } from '@/lib/auth/admin-guard';
import { getAdminClient } from '@/lib/supabase/admin';
import { consumePersistentRateLimit } from '@/lib/security/rate-limit';
import { fail, ok } from '@/lib/api';
import { checkPassword } from '@/lib/security/password';
import { logAudit } from '@/lib/security/audit';
import { createAdminSessionToken, setAdminSessionCookie } from '@/lib/auth/session';

const NewPasswordSchema = z.string().max(128);

const Body = z.object({ currentPassword: z.string().min(1, 'Enter your current password').max(128), newPassword: NewPasswordSchema });

/** POST /api/admin/account/password — change own password after re-checking the current one. */
export async function POST(request: NextRequest) {
  const g = await guardAdmin(request);
  if (!g.ok) return g.response;

  const limit = await consumePersistentRateLimit({ namespace: 'admin-password-change', identifier: g.admin.id, limit: 5, windowMs: 15 * 60 * 1000 });
  if (!limit.allowed) return fail('Too many attempts. Please try again in a few minutes.', 429);

  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Invalid request');
  const { currentPassword, newPassword } = parsed.data;
  if (currentPassword === newPassword) return fail('Choose a password different from the current one');
  const weak = checkPassword(newPassword, 'admin', { email: g.admin.email, name: g.admin.name });
  if (weak) return fail(weak);

  // Verify the current password on a throwaway client so this request's own session cookies are untouched.
  const verifier = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: check, error: checkErr } = await verifier.auth.signInWithPassword({ email: g.admin.email, password: currentPassword });
  if (checkErr || !check?.user || check.user.id !== g.admin.id) return fail('Your current password is not correct', 400);
  await verifier.auth.signOut().catch(() => {});

  const { error } = await getAdminClient().auth.admin.updateUserById(g.admin.id, { password: newPassword });
  if (error) return fail('Could not update the password. Please try again.', 500);

  // Every other device is signed out; this one gets a fresh session.
  await getAdminClient().from('profiles').update({ sessions_valid_after: new Date().toISOString() }).eq('id', g.admin.id);
  await setAdminSessionCookie(await createAdminSessionToken({ id: g.admin.id, email: g.admin.email, name: g.admin.name, role: g.admin.role }));
  await logAudit({ action: 'admin.password_changed', userId: g.admin.id, entity: 'profile', entityId: g.admin.id, request });
  return ok({ changed: true });
}
