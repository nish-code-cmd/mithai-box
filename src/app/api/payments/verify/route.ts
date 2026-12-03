import { NextRequest, NextResponse } from 'next/server';
import { getAdminClient } from '@/lib/supabase/admin';
import { VerifyPaymentSchema } from '@/lib/validation/schemas';
import { verifyPaymentSignature } from '@/lib/payments/razorpay';
import { markOrderPaid } from '@/server/services/order.service';
import { isTrustedMutation } from '@/lib/security/request';

export async function POST(request: NextRequest) {
  try {
    if (!isTrustedMutation(request)) {
      return NextResponse.json({ success: false, error: 'Invalid request origin' }, { status: 403 });
    }
    const parsed = VerifyPaymentSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: 'Validation failed' }, { status: 400 });
    }
    const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = parsed.data;

    // Mock payments are possible only outside production, and only for orders created in mock mode.
    const mockAllowed = process.env.NODE_ENV !== 'production' && razorpay_order_id.startsWith('order_mock_');
    if (!mockAllowed) {
      let valid = false;
      try {
        valid = verifyPaymentSignature(razorpay_order_id, razorpay_payment_id, razorpay_signature);
      } catch (err) {
        console.error('[Payment verify]', (err as Error).message);
      }
      if (!valid) return NextResponse.json({ success: false, error: 'Invalid payment signature' }, { status: 400 });
    }

    // The signature covers razorpay_order_id: it must be the one stored on this order.
    const { data: stored } = await getAdminClient().from('orders').select('id, razorpay_order_id').eq('id', orderId).maybeSingle();
    if (!stored || stored.razorpay_order_id !== razorpay_order_id) {
      return NextResponse.json({ success: false, error: 'Payment does not match this order' }, { status: 400 });
    }
    const result = await markOrderPaid({ orderId, razorpayOrderId: razorpay_order_id, razorpayPaymentId: razorpay_payment_id });
    if (!result.ok || !result.order) {
      return NextResponse.json({ success: false, error: result.error ?? 'Order not found' }, { status: 404 });
    }
    return NextResponse.json({
      success: true,
      message: 'Payment verified and order confirmed successfully',
      data: { ...result.order, payment_status: 'paid', status: 'confirmed' },
    });
  } catch (err) {
    console.error('[Payment Verification Error]', err);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
