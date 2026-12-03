import { NextResponse } from 'next/server';
import { clearAdminSessionCookie } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';

/** POST /api/admin/auth/logout — clears the signed admin cookie and the Supabase session. */
export async function POST() {
  try {
    const supabase = await createClient();
    await supabase.auth.signOut();
  } catch {
    // ignore — still clear our cookie
  }
  await clearAdminSessionCookie().catch(() => {});
  return NextResponse.json({ success: true });
}
