/**
 * Admin Orders API
 * GET /api/admin/orders — list with status / payment filters and order-number / customer search
 */
import { NextRequest, NextResponse } from 'next/server';
import { guardAdmin } from '@/lib/auth/admin-guard';
import { getAdminClient } from '@/lib/supabase/admin';
import { ORDER_STATUSES } from '@/lib/pricing';
import { parsePaging, safeSearch } from '@/lib/api';

export async function GET(request: NextRequest) {
  const g = await guardAdmin(request);
  if (!g.ok) return g.response;
  try {
    const sp = new URL(request.url).searchParams;
    const { page, limit, from, to } = parsePaging(sp);
    const status = sp.get('status');
    const paymentStatus = sp.get('payment_status');
    const search = safeSearch(sp.get('search') ?? '');

    let query = getAdminClient()
      .from('orders')
      .select('*, profiles(name, phone, email), order_items(*)', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(from, to);

    if (status && (ORDER_STATUSES as readonly string[]).includes(status)) query = query.eq('status', status);
    if (paymentStatus) query = query.eq('payment_status', paymentStatus);
    if (search) query = query.ilike('order_number', `%${search}%`);

    const { data, error, count } = await query;
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    return NextResponse.json({
      orders: data ?? [],
      total: count ?? 0,
      page,
      limit,
      totalPages: Math.ceil((count ?? 0) / limit),
    });
  } catch (err) {
    console.error('[Admin Orders GET]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
