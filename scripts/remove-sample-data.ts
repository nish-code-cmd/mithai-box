/**
 * Delete all demo data created by `pnpm seed` (rows with is_sample = true). Real data is never touched.
 *   pnpm sample:remove            # dry run: shows what would be deleted
 *   pnpm sample:remove -- --yes   # actually delete
 * Products that already appear on real orders are archived (is_active=false) instead, to keep order history intact.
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
if (!url || !key) { console.error('[sample:remove] Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY.'); process.exit(1); }
const apply = process.argv.includes('--yes');
const db = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });

async function main() {
  const { data: products } = await db.from('products').select('id, slug').eq('is_sample', true);
  const ids = (products ?? []).map((p: any) => p.id);
  const { data: used } = ids.length ? await db.from('order_items').select('product_id').in('product_id', ids) : { data: [] as any[] };
  const usedIds = new Set((used ?? []).map((r: any) => r.product_id));
  const deletable = ids.filter((id: string) => !usedIds.has(id));
  const { count: cats } = await db.from('categories').select('id', { count: 'exact', head: true }).eq('is_sample', true);
  const { count: bans } = await db.from('banners').select('id', { count: 'exact', head: true }).eq('is_sample', true);
  console.log(`[sample:remove] ${deletable.length} product(s) to delete, ${usedIds.size} to archive (used by orders), ${cats ?? 0} categor(ies), ${bans ?? 0} banner(s).`);
  if (!apply) { console.log('[sample:remove] Dry run. Re-run with  -- --yes  to apply.'); return; }

  if (deletable.length) { const { error } = await db.from('products').delete().in('id', deletable); if (error) throw new Error(error.message); }
  if (usedIds.size) { await db.from('products').update({ is_active: false, is_featured: false }).in('id', [...usedIds]); }
  await db.from('banners').delete().eq('is_sample', true);
  // Categories: delete only those with no remaining products.
  const { data: sc } = await db.from('categories').select('id').eq('is_sample', true);
  for (const c of sc ?? []) {
    const { count } = await db.from('products').select('id', { count: 'exact', head: true }).eq('category_id', (c as any).id);
    if (!count) await db.from('categories').delete().eq('id', (c as any).id);
  }
  console.log('[sample:remove] Done. Sample images in public/sample can now be deleted from the repo (rm -r public/sample).');
}
main().catch((e) => { console.error('[sample:remove] Failed:', e.message ?? e); process.exit(1); });
