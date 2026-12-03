import { NextRequest, NextResponse } from 'next/server';
import { getAdminClient } from '@/lib/supabase/admin';
import { verifyWebhookSignature } from '@/lib/payments/razorpay';
import { markOrderPaid } from '@/server/services/order.service';

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get('x-razorpay-signature');
    if (!signature) return NextResponse.json({ error: 'Missing signature' }, { status: 400 });

    let valid = false;
    try {
      valid = verifyWebhookSignature(rawBody, signature);
    } catch (err) {
      console.error('[Razorpay Webhook]', (err as Error).message);
      return NextResponse.json({ error: 'Webhook not configured' }, { status: 500 });
    }
    if (!valid) return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });

    const payload = JSON.parse(rawBody);
    const payment = payload.payload?.payment?.entity;
    const razorpayOrderId: string | undefined = payment?.order_id;

    if (payload.event === 'payment.captured' && razorpayOrderId) {
      const r = await markOrderPaid({ razorpayOrderId, razorpayPaymentId: String(payment.id) });
      if (!r.ok) console.warn('[Razorpay Webhook] captured but order not found', razorpayOrderId);
    } else if (payload.event === 'payment.failed' && razorpayOrderId) {
      await getAdminClient()
        .from('orders')
        .update({ payment_status: 'failed', updated_at: new Date().toISOString() })
        .eq('razorpay_order_id', razorpayOrderId)
        .eq('payment_status', 'pending');
    }
    return NextResponse.json({ status: 'ok' });
  } catch (err) {
    console.error('[Razorpay Webhook Error]', err);
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 });
  }
}
