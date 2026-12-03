/**
 * Create (or reset) a dummy CUSTOMER account for testing the storefront. Never grants admin rights.
 *   TEST_CUSTOMER_EMAIL=customer@example.com TEST_CUSTOMER_PASSWORD='...' pnpm bootstrap:customer
 * Credentials come only from the environment; nothing is hardcoded or committed.
 */
import { createClient } from '@supabase/supabase-js';
import { existsSync } from 'fs';
import path from 'path';

for (const f of ['.env.local', '.env']) {
  const p = path.resolve(process.cwd(), f);
  if (existsSync(p)) process.loadEnvFile(p);
}
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;
const email = (process.env.TEST_CUSTOMER_EMAIL ?? '').toLowerCase().trim();
const password = process.env.TEST_CUSTOMER_PASSWORD ?? '';
const fail = (m: string): never => { console.error(`[bootstrap-customer] ${m}`); process.exit(1); };
if (!url || !key) fail('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY.');
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail('Set TEST_CUSTOMER_EMAIL to a valid email.');
if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) fail('TEST_CUSTOMER_PASSWORD needs 8+ characters with a letter and a number.');

async function main() {
  const db = createClient(url!, key!, { auth: { autoRefreshToken: false, persistSession: false } });
  let userId: string | null = null;
  for (let page = 1; page <= 20 && !userId; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 });
    if (error) fail(error.message);
    userId = data.users.find((u) => u.email?.toLowerCase() === email)?.id ?? null;
    if (data.users.length < 200) break;
  }
  if (userId) {
    const { error } = await db.auth.admin.updateUserById(userId, { password, email_confirm: true });
    if (error) fail(error.message);
  } else {
    const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: 'Test Customer' } });
    if (error || !data.user) fail(error?.message ?? 'create failed');
    userId = data.user!.id;
  }
  // Never downgrade/upgrade silently: refuse if this email already belongs to staff.
  const { data: existing } = await db.from('profiles').select('role').eq('id', userId).maybeSingle();
  if (existing && existing.role && existing.role !== 'customer') fail(`That email already has role "${existing.role}". Use a different address for the test customer.`);
  const { error: pErr } = await db.from('profiles').upsert({ id: userId, email, name: 'Test Customer', role: 'customer', is_active: true, updated_at: new Date().toISOString() }, { onConflict: 'id' });
  if (pErr) fail(pErr.message);
  console.log(`[bootstrap-customer] OK — ${email} is a verified customer (role=customer).`);
}
main().catch((e) => fail(String(e?.message ?? e)));
