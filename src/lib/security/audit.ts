import type { NextRequest } from 'next/server';
import { getAdminClient } from '@/lib/supabase/admin';
import { getClientIp } from '@/lib/security/request';

export type AuditAction =
  | 'admin.login' | 'admin.login_failed' | 'admin.logout' | 'admin.password_changed' | 'admin.sessions_revoked'
  | 'admin.profile_updated' | 'settings.updated' | 'user.password_changed' | 'user.profile_updated' | 'admin.user_created';

/**
 * Appends a row to public.audit_logs. Never throws and never blocks the request: if the table is missing
 * (migration not applied) or the database is down, the action still succeeds.
 * Only non-sensitive facts go in `changes` (never passwords, tokens or full request bodies).
 */
export async function logAudit(params: { action: AuditAction; userId?: string | null; entity?: string; entityId?: string; request?: NextRequest; changes?: Record<string, unknown> }): Promise<void> {
  try {
    await getAdminClient().from('audit_logs').insert({
      user_id: params.userId ?? null,
      action: params.action,
      entity: params.entity ?? 'auth',
      entity_id: params.entityId ?? null,
      ip_address: params.request ? getClientIp(params.request) : null,
      changes: params.changes ?? null,
    });
  } catch (e) {
    console.error('[audit] could not write log:', (e as Error).message);
  }
}
