import { NextRequest } from 'next/server';
import { guardAdmin } from '@/lib/auth/admin-guard';
import { getAdminClient } from '@/lib/supabase/admin';
import { fail, ok } from '@/lib/api';

/** GET /api/admin/inventory?lowStock=true — stock <= low_stock_threshold evaluated numerically. */
export async function GET(request: NextRequest) {
  const g = await guardAdmin(request);
  if (!g.ok) return g.response;
  try {
    const lowStockOnly = new URL(request.url).searchParams.get('lowStock') === 'true';
    const { data: products, error } = await getAdminClient()
      .from('products')
      .select('id, name, sku, stock, low_stock_threshold, base_price, images, is_active, categories(name)')
      .eq('is_active', true)
      .order('stock', { ascending: true });
    if (error) return fail(error.message, 500);

    const items = (products ?? [])
      .filter((p: any) => !lowStockOnly || Number(p.stock) <= Number(p.low_stock_threshold))
      .map((p: any) => ({
        _id: p.id,
        id: p.id,
        product: { _id: p.id, name: p.name, sku: p.sku, basePrice: p.base_price, images: p.images, category: p.categories },
        quantityOnHand: p.stock,
        quantityReserved: 0,
        lowStockThreshold: p.low_stock_threshold,
        isLow: Number(p.stock) <= Number(p.low_stock_threshold),
      }));
    return ok(items);
  } catch (err) {
    console.error('[Admin Inventory GET]', err);
    return fail('Internal server error', 500);
  }
}
