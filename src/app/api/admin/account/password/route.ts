import { NextRequest } from 'next/server';
import { z } from 'zod';
import { createClient } from '@supabase/supabase-js';
import { guardAdmin } from '@/lib/auth/admin-guard';
import { getAdminClient } from '@/lib/supabase/admin';
import { consumePersistentRateLimit } from '@/lib/security/rate-limit';
import { fail, ok } from '@/lib/api';

const NewPasswordSchema = z
  .string()
  .min(12, 'Password must be at least 12 characters')
  .max(128)
  .regex(/[A-Z]/, 'Add an uppercase letter')
  .regex(/[a-z]/, 'Add a lowercase letter')
  .regex(/[0-9]/, 'Add a number')
  .regex(/[^A-Za-z0-9]/, 'Add a special character');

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

  // Verify the current password on a throwaway client so this request's own session cookies are untouched.
  const verifier = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: check, error: checkErr } = await verifier.auth.signInWithPassword({ email: g.admin.email, password: currentPassword });
  if (checkErr || !check?.user || check.user.id !== g.admin.id) return fail('Your current password is not correct', 400);
  await verifier.auth.signOut().catch(() => {});

  const { error } = await getAdminClient().auth.admin.updateUserById(g.admin.id, { password: newPassword });
  if (error) return fail('Could not update the password. Please try again.', 500);
  return ok({ changed: true });
}
