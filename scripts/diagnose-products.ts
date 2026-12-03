/** Runs the storefront's products query with the public (anon) key and prints the exact result.  Usage: npx tsx scripts/diagnose-products.ts */
import { createClient } from '@supabase/supabase-js';
import { existsSync } from 'fs';
import path from 'path';
for (const f of ['.env.local', '.env']) { const p = path.resolve(process.cwd(), f); if (existsSync(p)) process.loadEnvFile(p); }
const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anon = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const secret = process.env.SUPABASE_SECRET_KEY!;
console.log('Supabase project:', new URL(url).host);
async function main() {
  const pub = createClient(url, anon, { auth: { persistSession: false } });
  const adm = createClient(url, secret, { auth: { persistSession: false } });
  const a = await adm.from('products').select('id', { count: 'exact', head: true });
  console.log('1) products rows (service key):', a.count, a.error?.message ?? '');
  const b = await adm.from('products').select('id', { count: 'exact', head: true }).eq('is_active', true);
  console.log('2) active products (service key):', b.count, b.error?.message ?? '');
  const c = await pub.from('products').select('id', { count: 'exact', head: true }).eq('is_active', true);
  console.log('3) active products (public key / RLS):', c.count, c.error?.message ?? '');
  const d = await pub.from('products').select('*, categories(id, name, slug)', { count: 'exact' }).eq('is_active', true).order('created_at', { ascending: false }).range(0, 8);
  console.log('4) storefront query:', d.data?.length, d.error ? `ERROR ${d.error.code}: ${d.error.message}` : 'ok');
}
main().catch((e) => console.error('failed:', e.message));
