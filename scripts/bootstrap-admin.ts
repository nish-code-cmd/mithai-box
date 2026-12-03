/**
 * Create (or repair) the Super Admin in Supabase Auth + public.profiles.
 *
 *   ADMIN_BOOTSTRAP_EMAIL=you@example.com ADMIN_BOOTSTRAP_PASSWORD='a-strong-password' pnpm bootstrap:admin
 *
 * Reads NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY from .env.local. Idempotent: if the user
 * already exists, their password is reset to the supplied one and the profile is forced to
 * role=superadmin, is_active=true. Nothing is hardcoded.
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
const email = (process.env.ADMIN_BOOTSTRAP_EMAIL ?? '').toLowerCase().trim();
const password = process.env.ADMIN_BOOTSTRAP_PASSWORD ?? '';
const name = process.env.ADMIN_BOOTSTRAP_NAME || 'Ajay Packers Super Admin';

function fail(msg: string): never {
  console.error(`[bootstrap-admin] ${msg}`);
  process.exit(1);
}

if (!url || !key) fail('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY (set them in .env.local).');
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail('Set ADMIN_BOOTSTRAP_EMAIL to a valid email address.');
if (password.length < 12) fail('Set ADMIN_BOOTSTRAP_PASSWORD to a password of at least 12 characters.');

async function main() {
  const admin = createClient(url!, key!, { auth: { autoRefreshToken: false, persistSession: false } });

  // Find existing auth user (paginate; typical projects are small).
  let userId: string | null = null;
  for (let page = 1; page <= 20 && !userId; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) fail(`listUsers failed: ${error.message}`);
    userId = data.users.find((u) => u.email?.toLowerCase() === email)?.id ?? null;
    if (data.users.length < 200) break;
  }

  if (userId) {
    const { error } = await admin.auth.admin.updateUserById(userId, { password, email_confirm: true });
    if (error) fail(`Could not update existing user: ${error.message}`);
    console.log(`[bootstrap-admin] Existing auth user found — password reset.`);
  } else {
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: name },
    });
    if (error || !data.user) fail(`Could not create user: ${error?.message}`);
    userId = data.user.id;
    console.log(`[bootstrap-admin] Auth user created.`);
  }

  const { error: profileError } = await admin.from('profiles').upsert(
    { id: userId, email, name, role: 'superadmin', is_active: true, updated_at: new Date().toISOString() },
    { onConflict: 'id' }
  );
  if (profileError) fail(`Profile upsert failed: ${profileError.message}`);

  const { data: check } = await admin.from('profiles').select('role, is_active').eq('id', userId).single();
  if (check?.role !== 'superadmin' || !check.is_active) fail('Profile verification failed.');

  console.log(`[bootstrap-admin] OK — ${email} is a verified superadmin (role=superadmin, is_active=true).`);
  console.log(`[bootstrap-admin] Sign in at /admin/login. Remove ADMIN_BOOTSTRAP_PASSWORD from your environment afterwards.`);
}

main().catch((e) => fail(String(e?.message ?? e)));
