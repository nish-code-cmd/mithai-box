import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient as createJsClient } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/server';
import { getAdminClient } from '@/lib/supabase/admin';
import { consumePersistentRateLimit } from '@/lib/security/rate-limit';
import { isTrustedMutation } from '@/lib/security/request';
import { checkPassword } from '@/lib/security/password';
import { logAudit } from '@/lib/security/audit';

const Body = z.object({ currentPassword: z.string().min(1, 'Enter your current password').max(128), newPassword: z.string().max(128) });

/** POST /api/users/password — a signed-in customer changes their own password after re-entering the current one. */
export async function POST(request: NextRequest) {
  if (!isTrustedMutation(request)) return NextResponse.json({ success: false, error: 'Invalid request origin' }, { status: 403 });
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user?.email) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

  const rl = await consumePersistentRateLimit({ namespace: 'user-password-change', identifier: user.id, limit: 6, windowMs: 30 * 60 * 1000 });
  if (!rl.allowed) return NextResponse.json({ success: false, error: 'Too many attempts. Please try again in a few minutes.' }, { status: 429 });

  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'Invalid request' }, { status: 400 });
  const { currentPassword, newPassword } = parsed.data;
  if (currentPassword === newPassword) return NextResponse.json({ success: false, error: 'Choose a password different from the current one' }, { status: 400 });
  const weak = checkPassword(newPassword, 'customer', { email: user.email });
  if (weak) return NextResponse.json({ success: false, error: weak }, { status: 400 });

  const verifier = createJsClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: check, error: checkErr } = await verifier.auth.signInWithPassword({ email: user.email, password: currentPassword });
  if (checkErr || check?.user?.id !== user.id) return NextResponse.json({ success: false, error: 'Your current password is not correct' }, { status: 400 });
  await verifier.auth.signOut().catch(() => {});

  const { error } = await getAdminClient().auth.admin.updateUserById(user.id, { password: newPassword });
  if (error) return NextResponse.json({ success: false, error: 'Could not update the password. Please try again.' }, { status: 500 });
  // Sign out every other device that still holds an old session.
  await supabase.auth.signOut({ scope: 'others' }).catch(() => {});
  await logAudit({ action: 'user.password_changed', userId: user.id, entity: 'profile', entityId: user.id, request });
  return NextResponse.json({ success: true });
}
