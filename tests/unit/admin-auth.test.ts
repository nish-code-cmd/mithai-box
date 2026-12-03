import { describe, it, expect } from 'vitest';
import { signAdminToken, verifyAdminToken, type AdminTokenPayload } from '@/lib/auth/admin-token';

const secret = 'x'.repeat(48);
const now = 1_800_000_000;
const payload: AdminTokenPayload = { sub: 'u1', email: 'a@b.co', name: 'A', role: 'superadmin', exp: now + 3600 };

describe('admin session token', () => {
  it('round-trips a valid token', () => {
    expect(verifyAdminToken(signAdminToken(payload, secret), secret, now)).toEqual(payload);
  });
  it('rejects a token signed with another secret', () => {
    expect(verifyAdminToken(signAdminToken(payload, 'y'.repeat(48)), secret, now)).toBeNull();
  });
  it('rejects a tampered payload (privilege escalation attempt)', () => {
    const [, sig] = signAdminToken({ ...payload, role: 'admin' }, secret).split('.');
    const forgedBody = Buffer.from(JSON.stringify({ ...payload, role: 'superadmin', sub: 'attacker' })).toString('base64url');
    expect(verifyAdminToken(`${forgedBody}.${sig}`, secret, now)).toBeNull();
  });
  it('rejects expired tokens', () => {
    expect(verifyAdminToken(signAdminToken({ ...payload, exp: now - 1 }, secret), secret, now)).toBeNull();
  });
  it('rejects customer roles even when correctly signed', () => {
    expect(verifyAdminToken(signAdminToken({ ...payload, role: 'customer' as never }, secret), secret, now)).toBeNull();
  });
  it('rejects malformed input', () => {
    for (const bad of [undefined, null, '', 'abc', 'a.b.c', '.', 'a.']) expect(verifyAdminToken(bad as never, secret, now)).toBeNull();
  });
});
