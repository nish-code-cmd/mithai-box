import { createHash } from 'crypto';
import { getAdminClient } from '@/lib/supabase/admin';

interface PersistentRateLimitOptions {
  namespace: string;
  identifier: string;
  limit: number;
  windowMs: number;
}

/**
 * Persistent, cross-instance fixed-window rate limit backed by Postgres (public.consume_rate_limit).
 * Fails open if the database is unreachable so a storage outage never blocks customers.
 */
export async function consumePersistentRateLimit({
  namespace,
  identifier,
  limit,
  windowMs,
}: PersistentRateLimitOptions): Promise<{ allowed: boolean; retryAfterSeconds: number }> {
  const now = Date.now();
  const windowStart = Math.floor(now / windowMs) * windowMs;
  const expiresAt = new Date(windowStart + windowMs);
  const retryAfterSeconds = Math.max(1, Math.ceil((expiresAt.getTime() - now) / 1000));
  const fingerprint = createHash('sha256').update(`${namespace}:${identifier}:${windowStart}`).digest('hex');

  try {
    const { data, error } = await getAdminClient().rpc('consume_rate_limit', {
      p_fingerprint: fingerprint,
      p_expires_at: expiresAt.toISOString(),
    });
    if (error || typeof data !== 'number') return { allowed: true, retryAfterSeconds };
    return { allowed: data <= limit, retryAfterSeconds };
  } catch {
    return { allowed: true, retryAfterSeconds };
  }
}
