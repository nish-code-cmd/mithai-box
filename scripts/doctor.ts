/**
 * Diagnose why sign-in / sign-up fail on THIS machine. Prints no secrets.
 *   pnpm run diagnose                      # checks env, Supabase reachability, tables, RPC
 *   pnpm run diagnose -- --admin you@x.com # also checks that this admin account exists and has the right role
 */
import { createClient } from '@supabase/supabase-js';
import { existsSync } from 'fs';
import path from 'path';

for (const f of ['.env.local', '.env']) {
  const p = path.resolve(process.cwd(), f);
  if (existsSync(p)) process.loadEnvFile(p);
}
let bad = 0;
const ok = (m: string) => console.log(`✓ ${m}`);
const no = (m: string, fix: string) => { bad++; console.log(`✗ ${m}\n    → ${fix}`); };

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const pub = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const sec = process.env.SUPABASE_SECRET_KEY;
if (!existsSync(path.resolve('.env.local'))) no('.env.local not found in this folder', 'copy .env.example to .env.local and fill the Supabase values, then restart pnpm dev');
for (const [n, v] of [['NEXT_PUBLIC_SUPABASE_URL', url], ['NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', pub], ['SUPABASE_SECRET_KEY', sec]] as const) {
  v ? ok(`${n} is set`) : no(`${n} is missing`, 'add it to .env.local (Supabase → Project Settings → API) and restart pnpm dev');
}
if (!url || !pub || !sec) process.exit(1);
if (!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url)) no('NEXT_PUBLIC_SUPABASE_URL looks wrong', 'it must look like https://<project-ref>.supabase.co');

async function main() {
  const admin = createClient(url!, sec!, { auth: { persistSession: false, autoRefreshToken: false } });

  const list = await admin.auth.admin.listUsers({ page: 1, perPage: 1 });
  if (list.error) { no(`Cannot use the secret key against Supabase Auth: ${list.error.message}`, 'SUPABASE_SECRET_KEY must be the secret / service_role key (not the publishable key) from the same project as the URL'); return; }
  ok('Supabase reachable and the secret key works');

  const anon = createClient(url!, pub!, { auth: { persistSession: false } });
  const probe = await anon.auth.signInWithPassword({ email: 'doctor-probe@invalid.example', password: 'not-a-real-password-1' });
  if (probe.error && /invalid api key|apikey/i.test(probe.error.message)) no('Publishable key rejected by Supabase', 'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY must be from the same project as the URL');
  else ok('Publishable key accepted');

  const cols = ['id', 'email', 'name', 'phone', 'role', 'is_active', 'updated_at'];
  const prof = await admin.from('profiles').select(cols.join(',')).limit(1);
  if (prof.error) no(`public.profiles is not ready: ${prof.error.message}`, 'run supabase/migrations/20261114_complete_schema.sql, then 20261114_production_master.sql, then 20261203_storefront_admin_upgrade.sql, then 20261204_sample_data_flag.sql in the Supabase SQL Editor, in that order');
  else ok('public.profiles has the columns sign-up needs');

  const rl = await admin.rpc('consume_rate_limit', { p_fingerprint: 'doctor', p_expires_at: new Date(Date.now() + 60000).toISOString() });
  rl.error ? console.log(`! consume_rate_limit RPC missing (${rl.error.message}). Sign-in still works (rate limiting is skipped); run 20261203_storefront_admin_upgrade.sql to enable it.`) : ok('Rate-limit function present');

  const i = process.argv.indexOf('--admin');
  const email = i > -1 ? process.argv[i + 1]?.toLowerCase().trim() : '';
  if (email) {
    const p = await admin.from('profiles').select('id,role,is_active').eq('email', email).maybeSingle();
    if (p.error) no(`Lookup failed: ${p.error.message}`, 'see the profiles check above');
    else if (!p.data) no(`No profile row for ${email}`, `run: ADMIN_BOOTSTRAP_EMAIL=${email} ADMIN_BOOTSTRAP_PASSWORD='<new strong password>' pnpm bootstrap:admin`);
    else if (!['admin', 'superadmin'].includes(p.data.role)) no(`${email} exists but role is "${p.data.role}"`, 'run pnpm bootstrap:admin with this email to promote it to superadmin');
    else if (!p.data.is_active) no(`${email} is deactivated`, 'run pnpm bootstrap:admin with this email to reactivate it');
    else ok(`${email} is an active ${p.data.role}. If sign-in still fails, the password is wrong: re-run pnpm bootstrap:admin to set a new one.`);
  } else console.log('· Add "-- --admin you@example.com" to also check your admin account.');
}
main().then(() => { console.log(bad ? `\n${bad} problem(s) found. Fix them in order, then try again.` : '\nSetup looks healthy.'); process.exit(bad ? 1 : 0); }).catch((e) => { console.log(`✗ Could not reach Supabase: ${e?.message ?? e}\n    → check your internet/VPN and that the project is not paused (Supabase dashboard)`); process.exit(1); });
