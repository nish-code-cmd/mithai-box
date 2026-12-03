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
  };
}
