import { NextResponse, type NextRequest } from 'next/server';
import { getAdminSession } from '@/lib/auth/session';
import { isTrustedMutation } from '@/lib/security/request';
import { logAudit } from '@/lib/security/audit';
import { clearAdminSessionCookie } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';

/** POST /api/admin/auth/logout — clears the signed admin cookie and the Supabase session. */
export async function POST(request: NextRequest) {
  if (!isTrustedMutation(request)) return NextResponse.json({ success: false, error: 'Cross-origin request blocked' }, { status: 403 });
  const session = await getAdminSession().catch(() => null);
  if (session) await logAudit({ action: 'admin.logout', userId: session.admin.id, request });
  try {
    const supabase = await createClient();
    await supabase.auth.signOut();
  } catch {
    // ignore — still clear our cookie
  }
  await clearAdminSessionCookie().catch(() => {});
  return NextResponse.json({ success: true });
}
