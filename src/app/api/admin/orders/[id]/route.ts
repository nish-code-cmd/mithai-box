import { NextRequest } from 'next/server';
import { z } from 'zod';
import { guardAdmin } from '@/lib/auth/admin-guard';
import { getAdminClient } from '@/lib/supabase/admin';
import { isValidOrderStatusTransition, ORDER_STATUSES } from '@/lib/pricing';
import { fail, ok } from '@/lib/api';
import { sendDispatchNotificationEmail, sendSafely } from '@/lib/email';

type Params = { params: Promise<{ id: string }> };

const trimmedOrNull = z.preprocess((v) => (typeof v === 'string' && v.trim() === '' ? null : v), z.string().trim().max(500).nullable());

const UpdateOrderSchema = z.object({
  status: z.enum(ORDER_STATUSES).optional(),
  payment_status: z.enum(['pending', 'paid', 'failed', 'refunded']).optional(),
  courier_name: trimmedOrNull.optional(),
  tracking_number: trimmedOrNull.optional(),
  tracking_url: z.preprocess(
    (v) => (typeof v === 'string' && v.trim() === '' ? null : v),
    z.string().trim().url().max(500).refine((u) => /^https?:\/\//i.test(u), 'Tracking URL must start with http(s)://').nullable()
  ).optional(),
  admin_notes: z.preprocess((v) => (typeof v === 'string' && v.trim() === '' ? null : v), z.string().trim().max(2000).nullable()).optional(),
});

export async function GET(request: NextRequest, { params }: Params) {
  const g = await guardAdmin(request);
  if (!g.ok) return g.response;
  try {
    const { id } = await params;
    const { data: order, error } = await getAdminClient()
      .from('orders')
      .select('*, order_items(*), profiles(name, phone, email)')
      .eq('id', id)
      .maybeSingle();
    if (error || !order) return fail('Order not found', 404);
    return ok(order);
  } catch (err) {
    console.error('[Admin Order GET]', err);
    return fail('Internal server error', 500);
  }
}

/** Update fulfilment: status (validated transition), payment status, courier, tracking and internal notes. */
export async function PUT(request: NextRequest, { params }: Params) {
  const g = await guardAdmin(request);
  if (!g.ok) return g.response;
  try {
    const { id } = await params;
    const parsed = UpdateOrderSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail(`${parsed.error.issues[0]?.path.join('.') || 'input'}: ${parsed.error.issues[0]?.message}`);
    const input = parsed.data;

    const admin = getAdminClient();
    const { data: current } = await admin
      .from('orders')
      .select('id, status, courier_name, tracking_number')
      .eq('id', id)
      .maybeSingle();
    if (!current) return fail('Order not found', 404);

    const update: Record<string, unknown> = { updated_at: new Date().toISOString() };
    for (const key of ['payment_status', 'courier_name', 'tracking_number', 'tracking_url', 'admin_notes'] as const) {
      if (input[key] !== undefined) update[key] = input[key];
    }

    if (input.status && input.status !== current.status) {
      if (input.status === 'cancelled') return fail('Use the Cancel action to cancel an order (it restores stock).');
      if (!isValidOrderStatusTransition(current.status, input.status)) {
        return fail(`Cannot move an order from "${current.status}" to "${input.status}"`);
      }
      if (input.status === 'shipped') {
        const courier = input.courier_name ?? current.courier_name;
        const tracking = input.tracking_number ?? current.tracking_number;
        if (!courier || !tracking) return fail('Courier name and tracking / LR number are required before marking an order as shipped');
        update.shipped_at = new Date().toISOString();
      }
      if (input.status === 'delivered') update.delivered_at = new Date().toISOString();
      update.status = input.status;
    }

    const { data: order, error } = await admin.from('orders').update(update).eq('id', id).select().single();
    if (error || !order) return fail('Order update failed', 400);
    if (input.status === 'shipped' && current.status !== 'shipped' && order.user_id) {
      const { data: profile } = await admin.from('profiles').select('email, name').eq('id', order.user_id).maybeSingle();
      if (profile?.email) {
        await sendSafely('dispatch', () => sendDispatchNotificationEmail(profile.email, { customerName: profile.name || 'Customer', orderNumber: order.order_number, courier: order.courier_name, trackingNumber: order.tracking_number, trackingUrl: order.tracking_url || undefined }));
      }
    }
    return ok(order);
  } catch (err) {
    console.error('[Admin Order PUT]', err);
    return fail('Internal server error', 500);
  }
}
