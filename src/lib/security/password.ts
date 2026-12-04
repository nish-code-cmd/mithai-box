/** Shared password rules. Pure (usable in client components and tests). */

// Passwords that appear at the top of every breach list. Compared case-insensitively, ignoring digits/symbols at the end.
const COMMON = new Set([
  'password', 'password1', 'passw0rd', 'qwerty', 'qwerty123', 'qwertyuiop', 'letmein', 'welcome', 'welcome1', 'admin', 'admin123', 'administrator',
  'iloveyou', 'monkey', 'dragon', 'football', 'baseball', 'abc123', 'abcd1234', '111111', '123456', '12345678', '123456789', '1234567890', '000000',
  'india123', 'india@123', 'mithai', 'mithaibox', 'mithaiboxwala', 'ajaypackers', 'mirzapur', 'shop123', 'changeme', 'test1234', 'sunshine', 'princess',
]);

export function isCommonPassword(pw: string): boolean {
  const lower = pw.toLowerCase();
  const stripped = lower.replace(/[^a-z]+$/g, '').replace(/^[^a-z]+/g, '');
  return COMMON.has(lower) || (stripped.length >= 4 && COMMON.has(stripped));
}

export type PasswordKind = 'customer' | 'admin';

/** Returns an error message, or null when the password is acceptable. */
export function checkPassword(pw: string, kind: PasswordKind, context: { email?: string; name?: string } = {}): string | null {
  const min = kind === 'admin' ? 12 : 10;
  if (pw.length < min) return `Password must be at least ${min} characters`;
  if (pw.length > 72) return 'Password is too long (72 characters maximum)';
  if (!/[A-Za-z]/.test(pw)) return 'Password must include a letter';
  if (!/\d/.test(pw)) return 'Password must include a number';
  if (kind === 'admin') {
    if (!/[A-Z]/.test(pw)) return 'Add an uppercase letter';
    if (!/[a-z]/.test(pw)) return 'Add a lowercase letter';
    if (!/[^A-Za-z0-9]/.test(pw)) return 'Add a special character';
  }
  if (isCommonPassword(pw)) return 'That password is too common. Choose something harder to guess';
  const local = (context.email ?? '').split('@')[0]?.toLowerCase();
  if (local && local.length >= 4 && pw.toLowerCase().includes(local)) return 'Password must not contain your email name';
  if (/^(.)\1+$/.test(pw)) return 'Password is too repetitive';
  return null;
}
