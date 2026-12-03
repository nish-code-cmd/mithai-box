import type { MetadataRoute } from 'next';
import { createClient } from '@supabase/supabase-js';
import { SITE_URL } from '@/lib/seo';

export const revalidate = 3600;

/** Static pages + every active category and product, read from the database (falls back to static pages if the DB is unreachable). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const page = (path: string, priority: number, changeFrequency: 'daily' | 'weekly' | 'monthly' | 'yearly' = 'monthly') => ({
    url: `${SITE_URL}${path}`, lastModified: now, changeFrequency, priority,
  });
  const entries: MetadataRoute.Sitemap = [
    page('', 1, 'weekly'), page('/products', 0.9, 'daily'), page('/about', 0.7), page('/contact', 0.7),
    page('/wholesale', 0.8), page('/custom-packaging', 0.8), page('/corporate-gifting', 0.8),
    page('/privacy-policy', 0.3, 'yearly'), page('/terms', 0.3, 'yearly'), page('/shipping-policy', 0.3, 'yearly'), page('/returns-policy', 0.3, 'yearly'),
  ];

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return entries;
  try {
    const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    const [cats, prods] = await Promise.all([
      db.from('categories').select('slug, updated_at').eq('is_active', true),
      db.from('products').select('slug, updated_at').eq('is_active', true).limit(5000),
    ]);
    for (const c of cats.data ?? []) entries.push({ url: `${SITE_URL}/categories/${c.slug}`, lastModified: c.updated_at ? new Date(c.updated_at) : now, changeFrequency: 'weekly', priority: 0.8 });
    for (const p of prods.data ?? []) entries.push({ url: `${SITE_URL}/products/${p.slug}`, lastModified: p.updated_at ? new Date(p.updated_at) : now, changeFrequency: 'weekly', priority: 0.7 });
  } catch (e) {
    console.error('[sitemap] database read failed, serving static pages only', e);
  }
  return entries;
}
