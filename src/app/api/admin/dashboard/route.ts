import { NextResponse } from 'next/server';
import { guardAdmin } from '@/lib/auth/admin-guard';
import { getDashboardStats } from '@/server/services/admin-stats';

/** GET /api/admin/dashboard — live KPIs (grand_total, discount, numeric low-stock alerts). */
export async function GET() {
  const g = await guardAdmin();
  if (!g.ok) return g.response;
  try {
    const stats = await getDashboardStats();
    return NextResponse.json({ success: true, stats, recentOrders: stats.recentOrders });
  } catch (err) {
    console.error('[Admin Dashboard] Error:', err);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
