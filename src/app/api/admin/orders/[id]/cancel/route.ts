import { NextRequest } from 'next/server';
import { guardAdmin } from '@/lib/auth/admin-guard';
import { getAdminClient } from '@/lib/supabase/admin';
import { isValidOrderStatusTransition } from '@/lib/pricing';
import { fail, ok } from '@/lib/api';

/** POST /api/admin/orders/[id]/cancel — cancels and, if stock was already deducted (paid), restores it. */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const g = await guardAdmin(request);
  if (!g.ok) return g.response;
  try {
    const { id } = await params;
    const body = await request.json().catch(() => ({}));
    const reason = typeof body?.reason === 'string' ? body.reason.trim().slice(0, 500) : '';

    const admin = getAdminClient();
    const { data: order } = await admin.from('orders').select('id, order_number, status, payment_status, admin_notes').eq('id', id).maybeSingle();
    if (!order) return fail('Order not found', 404);
    if (!isValidOrderStatusTransition(order.status, 'cancelled')) {
      return fail(`An order that is "${order.status}" cannot be cancelled`);
    }

    // Claim the cancellation so concurrent clicks can't restore stock twice.
    const note = `Cancelled by ${g.admin.email}${reason ? `: ${reason}` : ''}`;
    const { data: updated } = await admin
      .from('orders')
      .update({
        status: 'cancelled',
        admin_notes: [order.admin_notes, note].filter(Boolean).join('\n'),
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .eq('status', order.status)
      .select()
      .maybeSingle();
    if (!updated) return fail('Order was modified by someone else — refresh and try again', 409);

    if (order.payment_status === 'paid') {
      const { data: items } = await admin.from('order_items').select('product_id, quantity').eq('order_id', id);
      for (const it of items ?? []) {
        if (!it.product_id) continue;
        await admin.rpc('adjust_stock', {
          p_product_id: it.product_id,
          p_delta: it.quantity,
          p_reason: `Order ${order.order_number} cancelled`,
          p_actor: g.admin.email,
        });
      }
    }
    return ok(updated);
  } catch (err) {
    console.error('[Admin Order Cancel]', err);
    return fail('Internal server error', 500);
  }
}
