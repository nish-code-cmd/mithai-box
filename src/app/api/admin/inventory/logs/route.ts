import { NextRequest } from 'next/server';
import { guardAdmin } from '@/lib/auth/admin-guard';
import { getAdminClient } from '@/lib/supabase/admin';
import { fail, ok } from '@/lib/api';

export async function GET(request: NextRequest) {
  const g = await guardAdmin(request);
  if (!g.ok) return g.response;
  try {
    const sp = new URL(request.url).searchParams;
    const productId = sp.get('productId');
    const limit = Math.min(200, Math.max(1, parseInt(sp.get('limit') || '50', 10) || 50));

    let query = getAdminClient()
      .from('inventory_logs')
      .select('*, products(id, name, sku)')
      .order('created_at', { ascending: false })
      .limit(limit);
    if (productId) query = query.eq('product_id', productId);

    const { data, error } = await query;
    if (error) return fail(error.message, 500);
    return ok(data ?? []);
  } catch (err) {
    console.error('[Admin Inventory Logs]', err);
    return fail('Internal server error', 500);
  }
}
