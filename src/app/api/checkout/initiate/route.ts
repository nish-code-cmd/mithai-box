import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { getAdminClient } from '@/lib/supabase/admin';
import { InitiateCheckoutSchema } from '@/lib/validation/schemas';
import { createRazorpayOrder } from '@/lib/payments/razorpay';
import { calculateCart } from '@/server/services/cart.service';
import { createPendingOrder, generateOrderNumber } from '@/server/services/order.service';
import { consumePersistentRateLimit } from '@/lib/security/rate-limit';
import { getClientIp, isTrustedMutation } from '@/lib/security/request';

const ItemsSchema = z
  .array(z.object({ productId: z.string().min(1), quantity: z.coerce.number().int().min(1).max(100000) }))
  .max(100);

function paymentsConfigured(): boolean {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  return Boolean(process.env.RAZORPAY_KEY_ID && secret && !secret.includes('REPLACE'));
}

export async function POST(request: NextRequest) {
  try {
    if (!isTrustedMutation(request)) {
      return NextResponse.json({ success: false, error: 'Invalid request origin' }, { status: 403 });
    }
    const limited = await consumePersistentRateLimit({ namespace: 'checkout', identifier: getClientIp(request), limit: 15, windowMs: 10 * 60 * 1000 });
    if (!limited.allowed) {
      return NextResponse.json({ success: false, error: 'Too many checkout attempts. Please wait a few minutes.' }, { status: 429 });
    }

    const body = await request.json().catch(() => null);
    const parsed = InitiateCheckoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'Validation failed' }, { status: 400 });
    }

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    const admin = getAdminClient();

    // Items come from the signed-in user's saved cart, falling back to the client-supplied lines.
    // Only product ids + quantities are trusted from the client; prices are always read from the DB.
    let requested: { productId: string; quantity: number }[] = [];
    if (user) {
      const { data } = await admin.from('cart_items').select('product_id, quantity').eq('user_id', user.id);
      requested = (data ?? []).map((r: any) => ({ productId: r.product_id, quantity: r.quantity }));
    }
    if (requested.length === 0) {
      const raw = (body as any)?.items;
      const items = ItemsSchema.safeParse(Array.isArray(raw) ? raw.map((it: any) => ({ productId: it.productId ?? it.id, quantity: it.quantity })) : []);
      if (items.success) requested = items.data;
    }
    if (requested.length === 0) {
      return NextResponse.json({ success: false, error: 'Your cart is empty' }, { status: 400 });
    }

    const calc = await calculateCart(requested, parsed.data.couponCode);
    if (!calc.isValid) {
      return NextResponse.json({ success: false, error: calc.errors[0] ?? 'Cart is invalid', errors: calc.errors }, { status: 400 });
    }
    if (parsed.data.couponCode && calc.couponError) {
      return NextResponse.json({ success: false, error: calc.couponError }, { status: 400 });
    }

    const live = paymentsConfigured();
    if (!live && process.env.NODE_ENV === 'production') {
      return NextResponse.json({ success: false, error: 'Online payments are not available right now. Please contact us to place your order.' }, { status: 503 });
    }

    const orderNumber = generateOrderNumber();
    let razorpayOrderId: string;
    if (live) {
      try {
        const rp = await createRazorpayOrder({ amount: Math.round(calc.grandTotal * 100), currency: 'INR', receipt: orderNumber });
        razorpayOrderId = rp.id;
      } catch (err) {
        console.error('[Checkout] Razorpay order failed', err);
        return NextResponse.json({ success: false, error: 'Could not start payment. Please try again.' }, { status: 502 });
      }
    } else {
      razorpayOrderId = `order_mock_${Date.now()}`; // development only
    }

    const order = await createPendingOrder({
      userId: user?.id ?? null,
      calculation: calc,
      orderNumber,
      razorpayOrderId,
      // A signed-in customer's order always carries the account email (never a value typed into the form).
      shippingAddress: { ...parsed.data.shippingAddress, contact: { ...parsed.data.contact, ...(user?.email ? { email: user.email } : {}) } },
    });
    if (!order) return NextResponse.json({ success: false, error: 'Failed to create order' }, { status: 500 });

    return NextResponse.json({
      success: true,
      data: {
        orderId: order.id,
        orderNumber: order.order_number,
        razorpayOrderId,
        amount: calc.grandTotal,
        currency: 'INR',
        razorpayKeyId: live ? process.env.RAZORPAY_KEY_ID : 'rzp_test_placeholder',
        mock: !live,
      },
    });
  } catch (err) {
    console.error('[Checkout Initiate Error]', err);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
