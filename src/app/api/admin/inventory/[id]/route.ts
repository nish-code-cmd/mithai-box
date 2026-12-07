import { revalidateStorefront } from '@/lib/revalidate';
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { guardAdmin } from '@/lib/auth/admin-guard';
import { getAdminClient } from '@/lib/supabase/admin';
import { fail, ok } from '@/lib/api';

const AdjustSchema = z
  .object({
    adjustment: z.coerce.number().int().optional(),
    stock: z.coerce.number().int().min(0).optional(),
    reason: z.string().trim().min(3, 'A reason of at least 3 characters is required').max(300),
  })
  .refine((v) => v.adjustment !== undefined || v.stock !== undefined, { message: 'Provide an adjustment or a new stock level' });

/** PUT /api/admin/inventory/[id] — atomic stock change with a mandatory reason and an inventory_logs row. */
export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const g = await guardAdmin(request);
  if (!g.ok) return g.response;
  try {
    const { id } = await params;
    const parsed = AdjustSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Invalid request');
    const { adjustment, stock, reason } = parsed.data;

    const admin = getAdminClient();
    const { data: product } = await admin.from('products').select('id, stock').eq('id', id).maybeSingle();
    if (!product) return fail('Product not found', 404);

    const delta = stock !== undefined ? stock - Number(product.stock) : (adjustment as number);
    if (delta === 0) return ok({ id, stock: product.stock, unchanged: true });

    const { data: newStock, error } = await admin.rpc('adjust_stock', {
      p_product_id: id,
      p_delta: delta,
      p_reason: reason,
      p_actor: g.admin.email,
    });
    if (error) return fail(error.message, 400);
    revalidateStorefront();
    return ok({ id, stock: newStock, previous: product.stock });
  } catch (err) {
    console.error('[Admin Inventory PUT]', err);
    return fail('Internal server error', 500);
  }
}
