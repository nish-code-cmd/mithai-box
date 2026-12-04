import { getAdminClient } from '@/lib/supabase/admin';

export interface LowStockItem {
  id: string;
  name: string;
  sku: string | null;
  stock: number;
  low_stock_threshold: number;
}

export interface DashboardStats {
  totalOrders: number;
  paidOrders: number;
  totalRevenue: number;
  totalDiscount: number;
  totalCustomers: number;
  activeProducts: number;
  pendingOrders: number;
  newEnquiries: number;
  activeCarts: number;
  lowStock: LowStockItem[];
  statusBreakdown: Record<string, number>;
  recentOrders: Record<string, any>[];
  /** last 7 days (oldest first), paid orders only, in the shop's local calendar days */
  daily: { label: string; revenue: number; orders: number }[];
  today: { revenue: number; orders: number; newCustomers: number };
  topProducts: { name: string; qty: number; revenue: number }[];
}

/** Single source of truth for the Overview dashboard (page + /api/admin/dashboard). */
export async function getDashboardStats(): Promise<DashboardStats> {
  const admin = getAdminClient();

  const [orders, paid, customers, products, pending, enquiries, carts, lowStock, recent] = await Promise.all([
    admin.from('orders').select('status'),
    admin.from('orders').select('grand_total, discount').eq('payment_status', 'paid'),
    admin.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'customer'),
    admin.from('products').select('id', { count: 'exact', head: true }).eq('is_active', true),
    admin.from('orders').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    admin.from('wholesale_enquiries').select('id', { count: 'exact', head: true }).eq('status', 'new'),
    admin.from('cart_items').select('user_id'),
    admin.rpc('low_stock_products'),
    admin
      .from('orders')
      .select('id, order_number, status, payment_status, grand_total, created_at, shipping_address, profiles(name, phone)')
      .order('created_at', { ascending: false })
      .limit(8),
  ]);

  // 7-day sales trend, today's numbers and best sellers (paid orders only). Days are bucketed in India time.
  const dayKey = (d: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(d);
  const weekAgo = new Date(Date.now() - 7 * 86400_000).toISOString();
  const [weekOrders, weekCustomers] = await Promise.all([
    admin.from('orders').select('id, grand_total, created_at').eq('payment_status', 'paid').gte('created_at', weekAgo),
    admin.from('profiles').select('id, created_at').eq('role', 'customer').gte('created_at', weekAgo),
  ]);
  const days: { key: string; label: string; revenue: number; orders: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400_000);
    days.push({ key: dayKey(d), label: new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'short' }).format(d), revenue: 0, orders: 0 });
  }
  for (const o of weekOrders.data ?? []) {
    const slot = days.find((d) => d.key === dayKey(new Date(o.created_at)));
    if (slot) { slot.revenue += Number(o.grand_total ?? 0); slot.orders += 1; }
  }
  const todayKey = days[days.length - 1].key;
  const newCustomers = (weekCustomers.data ?? []).filter((c: any) => dayKey(new Date(c.created_at)) === todayKey).length;
  const ids = (weekOrders.data ?? []).map((o: any) => o.id);
  const topMap = new Map<string, { name: string; qty: number; revenue: number }>();
  if (ids.length) {
    const { data: lines } = await admin.from('order_items').select('product_name, quantity, total_price').in('order_id', ids);
    for (const l of lines ?? []) {
      const cur = topMap.get(l.product_name) ?? { name: l.product_name, qty: 0, revenue: 0 };
      cur.qty += Number(l.quantity ?? 0); cur.revenue += Number(l.total_price ?? 0);
      topMap.set(l.product_name, cur);
    }
  }

  const statusBreakdown: Record<string, number> = {};
  for (const o of orders.data ?? []) statusBreakdown[o.status] = (statusBreakdown[o.status] ?? 0) + 1;

  const paidRows = paid.data ?? [];
  const totalRevenue = paidRows.reduce((s: number, o: any) => s + Number(o.grand_total ?? 0), 0);
  const totalDiscount = paidRows.reduce((s: number, o: any) => s + Number(o.discount ?? 0), 0);

  return {
    totalOrders: orders.data?.length ?? 0,
    paidOrders: paidRows.length,
    totalRevenue,
    totalDiscount,
    totalCustomers: customers.count ?? 0,
    activeProducts: products.count ?? 0,
    pendingOrders: pending.count ?? 0,
    newEnquiries: enquiries.count ?? 0,
    activeCarts: new Set((carts.data ?? []).map((c: any) => c.user_id)).size,
    lowStock: (lowStock.data ?? []).map((p: any) => ({
      id: p.id,
      name: p.name,
      sku: p.sku,
      stock: p.stock,
      low_stock_threshold: p.low_stock_threshold,
    })),
    statusBreakdown,
    recentOrders: recent.data ?? [],
    daily: days.map(({ label, revenue, orders }) => ({ label, revenue, orders })),
    today: { revenue: days[days.length - 1].revenue, orders: days[days.length - 1].orders, newCustomers },
    topProducts: [...topMap.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 5),
  };
}
