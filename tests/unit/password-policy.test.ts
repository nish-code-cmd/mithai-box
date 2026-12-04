import { describe, it, expect } from 'vitest';
import { checkPassword, isCommonPassword } from '@/lib/security/password';
import { signAdminToken, verifyAdminToken } from '@/lib/auth/admin-token';

describe('checkPassword', () => {
  it('accepts a good customer password', () => expect(checkPassword('Banaras-Peda-2026', 'customer')).toBeNull());
  it('rejects short, letter-less, digit-less passwords', () => {
    expect(checkPassword('abc12', 'customer')).toMatch(/10/);
    expect(checkPassword('1234567890123', 'customer')).toMatch(/letter/);
    expect(checkPassword('onlyletterspassword', 'customer')).toMatch(/number/);
  });
  it('rejects common and email-derived passwords', () => {
    expect(isCommonPassword('Password1')).toBe(true);
    expect(checkPassword('mithaibox2026', 'customer')).toMatch(/common/);
    expect(checkPassword('ravikumar-9876', 'customer', { email: 'ravikumar@gmail.com' })).toMatch(/email/);
  });
  it('is stricter for admins', () => {
    expect(checkPassword('Banaras-Peda-2026', 'admin')).toBeNull();
    expect(checkPassword('banaraspeda2026', 'admin')).toMatch(/uppercase/);
    expect(checkPassword('Banaraspeda2026', 'admin')).toMatch(/special/);
    expect(checkPassword('Short1!a', 'admin')).toMatch(/12/);
  });
});

describe('admin token', () => {
  const secret = 'x'.repeat(40);
  const base = { sub: 'u1', email: 'a@b.co', name: 'A', role: 'admin' as const, exp: Math.floor(Date.now() / 1000) + 600 };
  it('round-trips and keeps iat', () => {
    const t = signAdminToken({ ...base, iat: 123 }, secret);
    expect(verifyAdminToken(t, secret)?.iat).toBe(123);
  });
  it('rejects tampering, wrong secret, expiry and a forged role', () => {
    const t = signAdminToken(base, secret);
    expect(verifyAdminToken(t, 'y'.repeat(40))).toBeNull();
    const [b, s] = t.split('.');
    const forged = Buffer.from(JSON.stringify({ ...base, role: 'superadmin' })).toString('base64url');
    expect(verifyAdminToken(`${forged}.${s}`, secret)).toBeNull();
    expect(verifyAdminToken(`${b}.AAAA`, secret)).toBeNull();
    expect(verifyAdminToken(signAdminToken({ ...base, exp: 1 }, secret), secret)).toBeNull();
    expect(verifyAdminToken(undefined, secret)).toBeNull();
  });
});
