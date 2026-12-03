import { NextResponse, type NextRequest } from 'next/server';
import { getAdminSession, type IAdminUser } from './session';
import { isTrustedMutation } from '@/lib/security/request';

type GuardResult =
  | { ok: true; admin: IAdminUser }
  | { ok: false; response: NextResponse };

/**
 * Single guard for every /api/admin/** route:
 *  - verifies the signed admin session (and live profile)
 *  - rejects cross-origin mutations (CSRF defence in depth on top of SameSite=Lax)
 *  - optionally restricts by role
 *
 * Usage: const g = await guardAdmin(request); if (!g.ok) return g.response;
 */
export async function guardAdmin(request?: NextRequest, roles?: Array<'admin' | 'superadmin'>): Promise<GuardResult> {
  if (request && !['GET', 'HEAD', 'OPTIONS'].includes(request.method) && !isTrustedMutation(request)) {
    return { ok: false, response: NextResponse.json({ success: false, error: 'Cross-origin request blocked' }, { status: 403 }) };
  }
  const session = await getAdminSession();
  if (!session) {
    return { ok: false, response: NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 }) };
  }
  if (roles && !roles.includes(session.admin.role)) {
    return { ok: false, response: NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 }) };
  }
  return { ok: true, admin: session.admin };
}
