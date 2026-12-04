/**
 * Signed admin session tokens (HMAC-SHA256). Pure functions — the secret is passed in so this
 * module is trivially unit-testable. Token format: base64url(payloadJson).base64url(hmac)
 */
import { createHmac, timingSafeEqual } from 'crypto';

export interface AdminTokenPayload {
  sub: string;
  email: string;
  name: string;
  role: 'admin' | 'superadmin';
  /** expiry, unix seconds */
  exp: number;
  /** issued-at, unix seconds (lets the server revoke every older session) */
  iat?: number;
}

const b64u = (buf: Buffer) => buf.toString('base64url');

export function signAdminToken(payload: AdminTokenPayload, secret: string | Buffer): string {
  const body = b64u(Buffer.from(JSON.stringify(payload), 'utf8'));
  const sig = b64u(createHmac('sha256', secret).update(body).digest());
  return `${body}.${sig}`;
}

export function verifyAdminToken(token: string | undefined | null, secret: string | Buffer, nowSeconds = Math.floor(Date.now() / 1000)): AdminTokenPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expected = createHmac('sha256', secret).update(body).digest();
  let given: Buffer;
  try {
    given = Buffer.from(sig, 'base64url');
  } catch {
    return null;
  }
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as AdminTokenPayload;
    if (!payload || typeof payload.exp !== 'number' || payload.exp <= nowSeconds) return null;
    if (payload.role !== 'admin' && payload.role !== 'superadmin') return null;
    if (!payload.sub || !payload.email) return null;
    return payload;
  } catch {
    return null;
  }
}
