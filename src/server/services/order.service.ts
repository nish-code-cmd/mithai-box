/**
 * Order service (Supabase PostgreSQL).
 * Creates orders from server-priced lines and finalises payment idempotently.
 */
import { nanoid } from 'nanoid';
import { getAdminClient } from '@/lib/supabase/admin';
import type { CartCalculation } from './cart.service';

export { isValidOrderStatusTransition } from '@/lib/pricing';

export function generateOrderNumber(date: Date = new Date()): string {
  const ymd = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;
  return `MB-${ymd}-${nanoid(6).toUpperCase()}`;
}

export interface CreateOrderInput {
  userId: string | null;
  calculation: CartCalculation;
  shippingAddress: Record<string, unknown>;
  razorpayOrderId: string | null;
  orderNumber: string;
  customerNotes?: string | null;
}

export async function createPendingOrder(input: CreateOrderInput): Promise<{ id: string; order_number: string } | null> {
  const admin = getAdminClient();
  const c = input.calculation;
  const { data: order, error } = await admin
    .from('orders')
    .insert({
      order_number: input.orderNumber,
      user_id: input.userId,
      status: 'pending',
      payment_status: 'pending',
      payment_method: 'razorpay',
      razorpay_order_id: input.razorpayOrderId,
      subtotal: c.subtotal,
      discount: c.discount,
      gst_amount: c.gstAmount,
      shipping_charge: c.shippingCharge,
      grand_total: c.grandTotal,
      coupon_code: c.couponCode ?? null,
      shipping_address: input.shippingAddress,
      customer_notes: input.customerNotes ?? null,
    })
    .select('id, order_number')
    .single();

  if (error || !order) {
    console.error('[Order] insert failed', error?.message);
    return null;
  }

  const { error: itemsError } = await admin.from('order_items').insert(
    c.items.map((l) => ({
      order_id: order.id,
      product_id: l.productId,
      product_name: l.name,
      product_sku: l.sku,
      product_image: l.image,
      quantity: l.quantity,
      unit_price: l.unitPrice,
      total_price: l.lineTotal,
      gst_percent: l.gstPercent,
    }))
  );
  if (itemsError) {
    console.error('[Order] items insert failed', itemsError.message);
    await admin.from('orders').delete().eq('id', order.id);
    return null;
  }
  return order;
}

/**
 * Mark an order paid exactly once: confirms the order, deducts stock atomically (with audit log),
 * bumps coupon usage and clears the buyer's cart. Safe to call repeatedly (webhook + client verify).
 */
export async function markOrderPaid(opts: {
  orderId?: string;
  razorpayOrderId?: string;
  razorpayPaymentId: string;
}): Promise<{ ok: boolean; alreadyPaid?: boolean; error?: string; order?: { id: string; order_number: string; grand_total: number; user_id: string | null } }> {
  const admin = getAdminClient();
  let q = admin.from('orders').select('id, order_number, grand_total, user_id, payment_status, coupon_code, razorpay_order_id');
  if (opts.orderId) q = q.eq('id', opts.orderId);
  else if (opts.razorpayOrderId) q = q.eq('razorpay_order_id', opts.razorpayOrderId);
  else return { ok: false, error: 'Order reference required' };

  const { data: order } = await q.maybeSingle();
  if (!order) return { ok: false, error: 'Order not found' };
  if (opts.razorpayOrderId && order.razorpay_order_id !== opts.razorpayOrderId) {
    return { ok: false, error: 'Payment does not belong to this order' };
  }
  const summary = { id: order.id, order_number: order.order_number, grand_total: Number(order.grand_total), user_id: order.user_id };
  if (order.payment_status === 'paid') return { ok: true, alreadyPaid: true, order: summary };

  // Claim: only the request that flips pending -> paid performs the side effects.
  const { data: claimed } = await admin
    .from('orders')
    .update({
      payment_status: 'paid',
      status: 'confirmed',
      razorpay_payment_id: opts.razorpayPaymentId,
      updated_at: new Date().toISOString(),
    })
    .eq('id', order.id)
    .neq('payment_status', 'paid')
    .select('id')
    .maybeSingle();
  if (!claimed) return { ok: true, alreadyPaid: true, order: summary };

  const { data: items } = await admin.from('order_items').select('product_id, quantity').eq('order_id', order.id);
  for (const it of items ?? []) {
    if (!it.product_id) continue;
    const { data: ok } = await admin.rpc('decrement_stock', {
      p_product_id: it.product_id,
      p_qty: it.quantity,
      p_reason: `Order ${order.order_number}`,
      p_actor: 'system',
    });
    if (ok === false) {
      // Paid but short on stock: flag for the admin instead of failing the customer's payment.
      await admin.from('orders').update({ admin_notes: `Stock shortfall for product ${it.product_id} — review before dispatch.` }).eq('id', order.id);
    }
  }

  if (order.coupon_code) {
    const { data: cp } = await admin.from('coupons').select('used_count').eq('code', order.coupon_code).maybeSingle();
    if (cp) await admin.from('coupons').update({ used_count: Number(cp.used_count ?? 0) + 1 }).eq('code', order.coupon_code);
  }
  if (order.user_id) await admin.from('cart_items').delete().eq('user_id', order.user_id);

  return { ok: true, order: summary };
}
