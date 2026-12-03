import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { calculateCart } from '@/server/services/cart.service';
import { consumePersistentRateLimit } from '@/lib/security/rate-limit';
import { getClientIp, isTrustedMutation } from '@/lib/security/request';

const BodySchema = z.object({
  code: z.string().trim().min(1).max(50),
  items: z.array(z.object({ productId: z.string().min(1), quantity: z.coerce.number().int().min(1).max(100000) })).min(1).max(100),
});

/** Validates a coupon against the server-priced cart and returns the real discount. */
export async function POST(request: NextRequest) {
  try {
    if (!isTrustedMutation(request)) return NextResponse.json({ success: false, error: 'Invalid request origin' }, { status: 403 });
    const rl = await consumePersistentRateLimit({ namespace: 'coupon', identifier: getClientIp(request), limit: 20, windowMs: 10 * 60 * 1000 });
    if (!rl.allowed) return NextResponse.json({ success: false, error: 'Too many attempts. Please try again shortly.' }, { status: 429 });

    const parsed = BodySchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ success: false, error: 'Enter a coupon code and keep items in your cart' }, { status: 400 });

    const calc = await calculateCart(parsed.data.items, parsed.data.code);
    if (calc.couponError) return NextResponse.json({ success: false, error: calc.couponError }, { status: 400 });
    return NextResponse.json({
      success: true,
      data: {
        code: parsed.data.code.toUpperCase(),
        discountAmount: calc.discount,
        subtotal: calc.subtotal,
        grandTotal: calc.grandTotal,
      },
    });
  } catch (err) {
    console.error('[Coupon]', err);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE() {
  return NextResponse.json({ success: true, message: 'Coupon removed' });
}
