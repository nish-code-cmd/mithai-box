import { NextRequest, NextResponse } from 'next/server';
import { guardAdmin } from '@/lib/auth/admin-guard';
import { getAdminClient } from '@/lib/supabase/admin';
import { csvCell, fail, ok } from '@/lib/api';

/** GET /api/admin/reports/orders?format=csv — orders export (grand_total / discount). */
export async function GET(request: NextRequest) {
  const g = await guardAdmin(request);
  if (!g.ok) return g.response;
  try {
    const format = new URL(request.url).searchParams.get('format');
    const { data: orders, error } = await getAdminClient()
      .from('orders')
      .select('*, profiles(name, phone, email)')
      .order('created_at', { ascending: false })
      .limit(10000);
    if (error) return fail(error.message, 500);

    if (format !== 'csv') return ok(orders ?? []);

    const headers = [
      'Order Number', 'Date', 'Customer', 'Email', 'Phone', 'Status', 'Payment Status',
      'Subtotal', 'Discount', 'GST', 'Shipping', 'Grand Total', 'Coupon', 'Courier', 'Tracking Number',
    ];
    const rows = (orders ?? []).map((o: any) => {
      const addr = (o.shipping_address && typeof o.shipping_address === 'object' ? o.shipping_address : {}) as Record<string, any>;
      return [
        o.order_number,
        new Date(o.created_at).toISOString().split('T')[0],
        o.profiles?.name || addr.fullName || addr.name || 'Customer',
        o.profiles?.email || addr.contact?.email || '',
        o.profiles?.phone || addr.phone || '',
        o.status,
        o.payment_status,
        o.subtotal,
        o.discount,
        o.gst_amount,
        o.shipping_charge,
        o.grand_total,
        o.coupon_code || '',
        o.courier_name || '',
        o.tracking_number || '',
      ].map(csvCell).join(',');
    });

    return new NextResponse('﻿' + [headers.map(csvCell).join(','), ...rows].join('\r\n'), {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="orders-report-${new Date().toISOString().split('T')[0]}.csv"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    console.error('[Admin Orders Report]', err);
    return fail('Internal server error', 500);
  }
}
