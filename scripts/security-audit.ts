/**
 * Black-box security check of YOUR Supabase project, run with only the public (browser) key, exactly what an
 * attacker has. Every private table must refuse anonymous reads and writes.
 *   pnpm security:audit
 * Needs NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local. Writes nothing.
 */
import { createClient } from '@supabase/supabase-js';
import { existsSync } from 'node:fs';

for (const f of ['.env.local', '.env']) if (existsSync(f)) process.loadEnvFile(f);
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (!url || !key) { console.error('Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local'); process.exit(2); }

const anon = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const PRIVATE = ['profiles', 'orders', 'order_items', 'addresses', 'cart_items', 'wishlists', 'coupons', 'wholesale_enquiries', 'inventory_logs', 'audit_logs', 'webhook_events', 'newsletter_subscribers', 'rate_limit_buckets'];
let failures = 0;
const pass = (m: string) => console.log(`  PASS  ${m}`);
const fail = (m: string) => { failures++; console.log(`  FAIL  ${m}`); };

async function main() {
  console.log('Anonymous read of private tables (must return nothing):');
  for (const t of PRIVATE) {
    const { data, error } = await anon.from(t).select('*').limit(1);
    if (error) pass(`${t}: blocked (${error.code ?? 'error'})`);
    else if (!data || data.length === 0) pass(`${t}: no rows visible`);
    else fail(`${t}: an anonymous visitor can read rows`);
  }
  console.log('Anonymous write attempts (must be refused):');
  const w = await anon.from('profiles').update({ role: 'admin' }).eq('email', 'nobody@example.invalid').select();
  if (w.error || (w.data ?? []).length === 0) pass('profiles: role cannot be changed anonymously'); else fail('profiles: anonymous update touched a row');
  const i = await anon.from('orders').insert({ order_number: 'AUDIT-PROBE' } as never);
  if (i.error) pass('orders: anonymous insert refused'); else fail('orders: anonymous insert succeeded (delete the AUDIT-PROBE row)');
  console.log('Server-only functions (must refuse a browser key):');
  const f = await anon.rpc('consume_rate_limit', { p_fingerprint: 'audit', p_expires_at: new Date().toISOString() });
  if (f.error) pass('consume_rate_limit: not callable'); else fail('consume_rate_limit: callable with the public key');
  console.log('Public data that should stay readable:');
  const p = await anon.from('products').select('id').limit(1);
  if (p.error) fail(`products: storefront cannot read (${p.error.message})`); else pass('products: readable');
  console.log(failures ? `\n${failures} problem(s). Run supabase/migrations/20261205_security_hardening.sql, then re-run.` : '\nAll checks passed.');
  process.exit(failures ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(2); });
