/**
 * Seed the catalogue into Supabase: categories + realistic Indian mithai / dry-fruit / wedding / corporate boxes.
 *
 *   pnpm seed
 *
 * Idempotent and non-destructive: rows are matched on slug and only inserted when missing, so re-running never
 * overwrites prices, stock or images you have edited in the admin panel. Every row is flagged is_sample=true and
 * uses original placeholder artwork from /public/sample (see scripts/generate-sample-images.ts).
 * Remove it all before launch with:  pnpm sample:remove
 * Requires the 20261203 and 20261204 migrations to be applied first. Reads NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SECRET_KEY from .env.local.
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
if (!url || !key) {
  console.error('[seed] Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY (set them in .env.local).');
  process.exit(1);
}
import { SAMPLE_CATEGORIES as CATEGORIES, SAMPLE_PRODUCTS as PRODUCTS, sampleProductRow } from '../src/lib/sample-catalog';
const supabase = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });



async function main() {
  console.log('[seed] Categories…');
  const { error: catErr } = await supabase.from('categories').upsert(
    CATEGORIES.map((c) => ({ ...c, is_active: true, is_sample: true, image_url: `/sample/cat-${c.slug}.webp` })),
    { onConflict: 'slug', ignoreDuplicates: true }
  );
  if (catErr) throw new Error(`categories: ${catErr.message}`);

  const { data: cats, error: readErr } = await supabase.from('categories').select('id, slug');
  if (readErr) throw new Error(`categories read: ${readErr.message}`);
  const catId = new Map((cats ?? []).map((c: any) => [c.slug, c.id]));

  console.log('[seed] Products…');
  const rows = PRODUCTS.map((p) => ({ ...sampleProductRow(p), category_id: catId.get(p.cat) ?? null, is_sample: true }));
  const { error: prodErr } = await supabase.from('products').upsert(rows, { onConflict: 'slug', ignoreDuplicates: true });
  if (prodErr) throw new Error(`products: ${prodErr.message} (did you apply supabase/migrations/20261203_storefront_admin_upgrade.sql?)`);

  // Variants (size/capacity options) for a few products.
  const { data: prods } = await supabase.from('products').select('id, slug, sku').in('slug', ['kaju-katli-1kg-window-mithai-box', 'shagun-500g-magnetic-mithai-box', 'diwali-shubh-4-partition-dry-fruit-box']);
  const pid = new Map((prods ?? []).map((r: any) => [r.slug, r]));
  const variantRows: any[] = [];
  const addVariants = (slug: string, list: [string, string, number, number][]) => {
    const prod: any = pid.get(slug);
    if (!prod) return;
    list.forEach(([title, capacity, adj, stock], i) => variantRows.push({ product_id: prod.id, title, capacity, price_adjustment: adj, stock, sku: `${prod.sku}-V${i + 1}`, is_active: true }));
  };
  addVariants('kaju-katli-1kg-window-mithai-box', [['500 g', '500 g', -8, 3000], ['1 kg', '1 kg', 0, 5000], ['2 kg', '2 kg', 22, 800]]);
  addVariants('shagun-500g-magnetic-mithai-box', [['Royal Red', '500 g', 0, 1600], ['Emerald', '500 g', 0, 1600]]);
  addVariants('diwali-shubh-4-partition-dry-fruit-box', [['Standard', '4 cavities', 0, 1200], ['Deluxe (velvet insert)', '4 cavities', 25, 600]]);
  if (variantRows.length) {
    const { error: vErr } = await supabase.from('product_variants').upsert(variantRows, { onConflict: 'sku', ignoreDuplicates: true });
    if (vErr) console.warn(`[seed] variants skipped: ${vErr.message}`);
  }

  // Banners (only inserted when no sample banners exist yet).
  const { count } = await supabase.from('banners').select('id', { count: 'exact', head: true }).eq('is_sample', true);
  if (!count) {
    const { error: bErr } = await supabase.from('banners').insert([
      { title: 'Premium Mithai Packaging', subtitle: 'Diwali and wedding season collection', image_url: '/sample/banner-hero.webp', link_url: '/products', button_text: 'Shop Now', position: 'hero', sort_order: 1, is_sample: true },
      { title: 'Wholesale and Bulk Orders', subtitle: 'Direct from the manufacturer, pan-India dispatch', image_url: '/sample/banner-wholesale.webp', link_url: '/wholesale', button_text: 'Get a Quote', position: 'wholesale', sort_order: 2, is_sample: true },
      { title: 'Festive Collection', subtitle: 'Gift boxes for every celebration', image_url: '/sample/banner-festive.webp', link_url: '/categories/gift-hampers', button_text: 'Explore', position: 'festival_special', sort_order: 3, is_sample: true },
    ]);
    if (bErr) console.warn(`[seed] banners skipped: ${bErr.message}`);
  }

  console.log(`[seed] Done — ${CATEGORIES.length} categories, ${PRODUCTS.length} products (existing rows were left untouched).`);
}

main().catch((e) => {
  console.error('[seed] Failed:', e.message ?? e);
  process.exit(1);
});
