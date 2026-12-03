/**
 * Validate environment configuration without printing any secret values.
 *   pnpm env:check            # reads .env.local / .env (or the real environment on CI / Vercel)
 *   pnpm env:check -- --production
 */
import { existsSync } from 'fs';
import path from 'path';

for (const f of ['.env.local', '.env']) {
  const p = path.resolve(process.cwd(), f);
  if (existsSync(p)) process.loadEnvFile(p);
}
const prod = process.argv.includes('--production');
type Rule = { name: string; required: boolean; scope: 'public' | 'server'; hint: string; test?: (v: string) => string | null };
const rules: Rule[] = [
  { name: 'NEXT_PUBLIC_SUPABASE_URL', required: true, scope: 'public', hint: 'Supabase → Project Settings → API → Project URL', test: (v) => (/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(v) ? null : 'should look like https://<ref>.supabase.co') },
  { name: 'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', required: true, scope: 'public', hint: 'Supabase → Settings → API Keys → publishable (anon) key' },
  { name: 'SUPABASE_SECRET_KEY', required: true, scope: 'server', hint: 'Supabase → Settings → API Keys → secret (service_role) key. NEVER expose to the browser.' },
  { name: 'ADMIN_SESSION_SECRET', required: prod, scope: 'server', hint: 'Generate: openssl rand -base64 48 (min 32 chars)', test: (v) => (v.length >= 32 ? null : 'must be at least 32 characters') },
  { name: 'NEXT_PUBLIC_APP_URL', required: prod, scope: 'public', hint: 'Your live URL, e.g. https://your-site.vercel.app (no trailing slash)', test: (v) => (/^https?:\/\/[^/]+$/.test(v) ? null : 'no trailing slash / path') },
  { name: 'RAZORPAY_KEY_ID', required: false, scope: 'server', hint: 'Razorpay dashboard → API Keys (use test keys until launch)' },
  { name: 'RAZORPAY_KEY_SECRET', required: false, scope: 'server', hint: 'Razorpay dashboard → API Keys' },
  { name: 'RAZORPAY_WEBHOOK_SECRET', required: false, scope: 'server', hint: 'Razorpay dashboard → Webhooks' },
  { name: 'RESEND_API_KEY', required: false, scope: 'server', hint: 'resend.com → API Keys (only if EMAIL_PROVIDER=resend)' },
];
let bad = 0;
for (const r of rules) {
  const v = process.env[r.name];
  if (!v) { console.log(`${r.required ? '✗ MISSING ' : '· optional '} ${r.name}  — ${r.hint}`); if (r.required) bad++; continue; }
  const msg = r.test?.(v);
  if (msg) { console.log(`✗ INVALID  ${r.name}  — ${msg}`); bad++; } else console.log(`✓ set      ${r.name} (${r.scope})`);
}
const pay = ['RAZORPAY_KEY_ID', 'RAZORPAY_KEY_SECRET'].filter((n) => !!process.env[n]).length;
if (pay === 1) { console.log('✗ INVALID  Razorpay: set both RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET or neither'); bad++; }
if (prod && pay === 0) console.log('! Payments are NOT configured: checkout will refuse orders in production until Razorpay keys are set.');
if (prod && process.env.MOCK_EMAIL === 'true') { console.log('✗ INVALID  MOCK_EMAIL must not be true in production'); bad++; }
console.log(bad ? `\n${bad} problem(s) found.` : '\nEnvironment looks good.');
process.exit(bad ? 1 : 0);
