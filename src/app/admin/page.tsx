import React from 'react';
import Link from 'next/link';
import { IndianRupee, ShoppingCart, Package, AlertTriangle, ShoppingBag, MessageSquare, Download } from 'lucide-react';
import { getDashboardStats } from '@/server/services/admin-stats';
import { ORDER_STATUS_LABELS, ORDER_STATUS_COLORS } from '@/lib/constants';

export const dynamic = 'force-dynamic';

const inr = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;

function Stat({ label, value, hint, href, icon: Icon, tone = 'maroon' }: {
  label: string; value: string | number; hint: string; href?: string; icon: React.ElementType; tone?: 'maroon' | 'green' | 'amber';
}) {
  const tones = {
    maroon: 'bg-[#FAF7F0] text-[#681C2D]',
    green: 'bg-emerald-50 text-emerald-700',
    amber: 'bg-amber-50 text-amber-600',
  } as const;
  const body = (
    <div className="flex h-full items-center justify-between rounded-2xl border border-[#EDE4D6] bg-white p-5 shadow-sm transition-shadow duration-200 hover:shadow-md">
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">{label}</p>
        <p className="mt-1 font-display text-2xl font-bold text-[#24211F]">{value}</p>
        <span className="text-[10.5px] font-medium text-stone-500">{hint}</span>
      </div>
      <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`}>
        <Icon size={22} />
      </div>
    </div>
  );
  return href ? <Link href={href} className="block">{body}</Link> : body;
}

export default async function AdminDashboardPage() {
  const s = await getDashboardStats();
  const pipeline = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 p-4 sm:space-y-8 sm:p-6 lg:p-10">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#24211F]">Dashboard Overview</h1>
          <p className="mt-1 text-xs text-stone-500">Live orders, stock and wholesale pipeline for Ajay Packers</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/products/new" className="rounded-lg bg-[#681C2D] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#8B2B3F]">
            + Add New Box
          </Link>
          {/* Plain anchor + download: the CSV route is an API response, not a page. */}
          <a href="/api/admin/reports/orders?format=csv" download className="inline-flex items-center gap-1.5 rounded-lg border border-[#EDE4D6] bg-white px-4 py-2 text-xs font-semibold text-stone-700 transition-colors hover:bg-[#FAF7F0]">
            <Download size={13} /> Export Orders (CSV)
          </a>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 sm:gap-4 xl:grid-cols-3">
        <Stat label="Collected Revenue" value={inr(s.totalRevenue)} hint={`${s.paidOrders} paid orders · ${inr(s.totalDiscount)} discounts given`} icon={IndianRupee} tone="green" />
        <Stat label="Total Orders" value={s.totalOrders} hint={`${s.pendingOrders} awaiting payment`} href="/admin/orders" icon={ShoppingCart} />
        <Stat label="Active Products" value={s.activeProducts} hint="Manage catalogue →" href="/admin/products" icon={Package} />
        <Stat label="Low Stock Alerts" value={s.lowStock.length} hint="Stock at or below threshold" href="/admin/inventory?lowStock=true" icon={AlertTriangle} tone="amber" />
        <Stat label="Active Carts" value={s.activeCarts} hint="Customers with saved carts" href="/admin/carts" icon={ShoppingBag} />
        <Stat label="New Enquiries" value={s.newEnquiries} hint="Open wholesale pipeline →" href="/admin/enquiries" icon={MessageSquare} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-[#EDE4D6] bg-white p-4 shadow-sm sm:p-5 lg:col-span-8">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-[#24211F]">Sales, last 7 days</h2>
              <p className="text-[11px] text-stone-500">Paid orders only</p>
            </div>
            <div className="flex gap-4 text-right">
              <div><p className="text-[10px] font-semibold uppercase tracking-wider text-stone-500">Today</p><p className="font-display text-lg font-bold text-[#681C2D]">{inr(s.today.revenue)}</p></div>
              <div><p className="text-[10px] font-semibold uppercase tracking-wider text-stone-500">Orders today</p><p className="font-display text-lg font-bold text-[#24211F]">{s.today.orders}</p></div>
              <div><p className="text-[10px] font-semibold uppercase tracking-wider text-stone-500">New customers</p><p className="font-display text-lg font-bold text-[#24211F]">{s.today.newCustomers}</p></div>
            </div>
          </div>
          {(() => {
            const max = Math.max(1, ...s.daily.map((d) => d.revenue));
            return (
              <div className="flex h-36 items-end gap-2" role="img" aria-label={`Revenue per day: ${s.daily.map((d) => `${d.label} ${inr(d.revenue)}`).join(', ')}`}>
                {s.daily.map((d, i) => (
                  <div key={i} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1" title={`${d.label}: ${inr(d.revenue)} · ${d.orders} orders`}>
                    <span className="text-[9px] font-semibold text-stone-500">{d.revenue ? inr(d.revenue) : ''}</span>
                    <div className={`w-full rounded-t-md ${i === s.daily.length - 1 ? 'bg-[#681C2D]' : 'bg-[#681C2D]/35'}`} style={{ height: `${Math.max(d.revenue ? 6 : 2, (d.revenue / max) * 100)}%` }} />
                    <span className="text-[10px] font-medium text-stone-500">{d.label}</span>
                  </div>
                ))}
              </div>
            );
          })()}
        </div>
        <div className="rounded-2xl border border-[#EDE4D6] bg-white p-5 shadow-sm lg:col-span-4">
          <h2 className="mb-3 font-display text-lg font-bold text-[#24211F]">Best sellers (7 days)</h2>
          {s.topProducts.length ? (
            <ol className="space-y-2.5">
              {s.topProducts.map((p, i) => (
                <li key={p.name} className="flex items-center gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#FAF7F0] text-[11px] font-bold text-[#681C2D]">{i + 1}</span>
                  <div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold text-stone-800">{p.name}</p><p className="text-[10px] text-stone-400">{p.qty} sold</p></div>
                  <span className="text-xs font-bold text-stone-900">{inr(p.revenue)}</span>
                </li>
              ))}
            </ol>
          ) : <p className="py-6 text-center text-xs text-stone-400">No paid orders in the last 7 days.</p>}
        </div>
      </div>

      <div className="rounded-2xl border border-[#EDE4D6] bg-white p-5 shadow-sm">
        <h2 className="mb-3 font-display text-lg font-bold text-[#24211F]">Order pipeline</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {pipeline.map((st) => (
            <Link key={st} href={`/admin/orders?status=${st}`} className="rounded-xl border border-[#EDE4D6] bg-[#FAF7F0] p-3 transition-colors hover:bg-[#EDE4D6]">
              <div className="font-display text-xl font-bold text-[#681C2D]">{s.statusBreakdown[st] ?? 0}</div>
              <div className="text-[11px] font-medium text-stone-600">{ORDER_STATUS_LABELS[st] ?? st}</div>
            </Link>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-[#EDE4D6] bg-white p-4 shadow-sm sm:p-5 lg:col-span-8">
          <div className="mb-2 flex items-center justify-between sm:mb-4">
            <h2 className="font-display text-lg font-bold text-[#24211F]">Recent Orders</h2>
            <Link href="/admin/orders" className="text-xs font-semibold text-[#681C2D] hover:underline">View all</Link>
          </div>
          <div className="overflow-x-auto">
            <table className="adm-table w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#EDE4D6] text-stone-500">
                  <th className="pb-3 font-semibold">Order</th>
                  <th className="pb-3 font-semibold">Customer</th>
                  <th className="pb-3 font-semibold">Total</th>
                  <th className="pb-3 font-semibold">Status</th>
                  <th className="pb-3 font-semibold">Payment</th>
                  <th className="pb-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDE4D6]">
                {s.recentOrders.length ? s.recentOrders.map((o: any) => {
                  const addr = (o.shipping_address ?? {}) as Record<string, any>;
                  return (
                    <tr key={o.id} className="transition-colors hover:bg-[#FAF7F0]">
                      <td data-label="Order" className="adm-primary py-3 font-mono font-bold text-[#681C2D]">#{o.order_number}</td>
                      <td data-label="Customer" className="py-3">
                        <p className="font-semibold text-stone-800">{o.profiles?.name || addr.fullName || addr.name || addr.contact?.name || 'Customer'}</p>
                        <p className="text-[10px] text-stone-400">{o.profiles?.phone || addr.phone || addr.contact?.phone || ''}</p>
                      </td>
                      <td data-label="Total" className="py-3 font-bold text-stone-900">{inr(Number(o.grand_total))}</td>
                      <td data-label="Status" className="py-3">
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${ORDER_STATUS_COLORS[o.status] || 'bg-stone-100'}`}>{ORDER_STATUS_LABELS[o.status] || o.status}</span>
                      </td>
                      <td data-label="Payment" className={`py-3 text-[10px] font-bold uppercase ${o.payment_status === 'paid' ? 'text-emerald-700' : 'text-amber-700'}`}>{o.payment_status}</td>
                      <td data-label="Action" className="adm-actions py-3 text-right"><Link href={`/admin/orders/${o.id}`} className="font-semibold text-[#681C2D] hover:underline">Manage</Link></td>
                    </tr>
                  );
                }) : (
                  <tr><td colSpan={6} className="py-8 text-center text-stone-400">No orders yet. Orders placed by customers will appear here.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-2xl border border-[#EDE4D6] bg-white p-5 shadow-sm lg:col-span-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#24211F]">Low stock</h2>
            <Link href="/admin/inventory?lowStock=true" className="text-xs font-semibold text-[#681C2D] hover:underline">Restock</Link>
          </div>
          {s.lowStock.length ? (
            <ul className="divide-y divide-[#EDE4D6]">
              {s.lowStock.slice(0, 8).map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-stone-800">{p.name}</p>
                    <p className="text-[10px] text-stone-400">{p.sku ?? '—'} · alert at {p.low_stock_threshold}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${p.stock === 0 ? 'bg-red-50 text-red-600' : 'bg-amber-50 text-amber-700'}`}>
                    {p.stock === 0 ? 'Out' : `${p.stock} left`}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-6 text-center text-xs text-stone-400">All products are comfortably stocked.</p>
          )}
        </div>
      </div>
    </div>
  );
}
