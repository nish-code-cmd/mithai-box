/**
 * Fails when a tracked source file contains something that looks like a real credential.
 *   pnpm security:scan      (also runs in CI)
 * .env files are git-ignored and never scanned; placeholders such as REPLACE_ME are allowed.
 */
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const PATTERNS: [string, RegExp][] = [
  ['database URL with password', /postgres(?:ql)?:\/\/[^\s:'"]+:(?!\$|%s|<|\[|YOUR|PASSWORD|REPLACE|xxx)[^\s@'"]{4,}@/i],
  ['Supabase service/secret key', /sb_secret_[A-Za-z0-9_-]{10,}/],
  ['JWT-looking token', /eyJ[A-Za-z0-9_-]{15,}\.eyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{10,}/],
  ['Resend API key', /\bre_[A-Za-z0-9]{20,}\b/],
  ['Razorpay live key', /rzp_live_[A-Za-z0-9]{8,}/],
  ['GitHub token', /\bgh[pousr]_[A-Za-z0-9]{30,}\b/],
  ['Private key block', /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/],
];
const SKIP = /(^|\/)(pnpm-lock\.yaml|package-lock\.json|.*\.(png|jpe?g|webp|ico|woff2?|tgz))$/;

const files = execSync('git ls-files', { encoding: 'utf8' }).split('\n').filter((f) => f && !SKIP.test(f) && !f.startsWith('tests/') && f !== 'scripts/scan-secrets.ts');
let bad = 0;
for (const f of files) {
  let text = '';
  try { text = readFileSync(f, 'utf8'); } catch { continue; }
  for (const [name, re] of PATTERNS) {
    const m = text.match(re);
    if (m) { bad++; console.log(`${f}: ${name}`); }
  }
}
if (bad) { console.error(`\n${bad} possible secret(s) found. Remove them, rotate the credential, and read them from environment variables instead.`); process.exit(1); }
console.log(`Scanned ${files.length} files: no secrets found.`);
