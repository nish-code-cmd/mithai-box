import React from 'react';
import Link from 'next/link';
import { getAdminClient } from '@/lib/supabase/admin';
import { ORDER_STATUS_LABELS, ORDER_STATUS_COLORS } from '@/lib/constants';
import { Search } from 'lucide-react';
import { redirect } from 'next/navigation';
import Pager from '@/components/admin/Pager';
import { parsePage, totalPagesFor } from '@/lib/pagination';

const PAGE_SIZE = 10;

export const dynamic = 'force-dynamic';

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; search?: string; page?: string }>;
}) {
  const { status, search, page: pageParam } = await searchParams;
  const page = parsePage(pageParam);

  const adminClient = getAdminClient();

  let query = adminClient
    .from('orders')
    .select('*, profiles(name, phone), order_items(*)', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);

  if (status && status !== 'all') {
    query = query.eq('status', status);
  }
  if (search) {
    query = query.ilike('order_number', `%${search.replace(/[%,()*]/g, '')}%`);
  }

  const { data: ordersData, count } = await query;
  const orders = ordersData || [];
  const total = count ?? orders.length;
  const totalPages = totalPagesFor(total, PAGE_SIZE);
  if (page > totalPages) redirect(`/admin/orders?${new URLSearchParams({ ...(status ? { status } : {}), ...(search ? { search } : {}), ...(totalPages > 1 ? { page: String(totalPages) } : {}) })}`);

  return (
    <div className="p-4 sm:p-6 lg:p-10 space-y-5 sm:space-y-6 max-w-7xl mx-auto w-full">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#24211F]">Orders Management</h1>
          <p className="text-xs text-stone-500 mt-1">Review orders, update dispatch statuses, and print invoices</p>
        </div>
      </div>

      {/* Filter bar */}
      <div className="bg-white border border-[#EDE4D6] rounded-2xl p-3 sm:p-4 shadow-sm flex flex-col sm:flex-row gap-3 sm:gap-4 sm:items-center justify-between">
        <form method="GET" className="relative w-full sm:w-80">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
          <input
            type="search"
            name="search"
            defaultValue={search || ''}
            placeholder="Search order number..."
            className="w-full pl-9 pr-4 py-2.5 sm:py-2 border border-[#EDE4D6] rounded-lg text-base sm:text-xs focus:border-[#681C2D] focus:outline-none focus:ring-2 focus:ring-[#681C2D]/15"
          />
        </form>

        <div className="flex items-center gap-2 text-xs text-stone-600 flex-wrap">
          <span>Filter:</span>
          {['all', 'pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'].map((st) => (
            <Link
              key={st}
              href={st === 'all' ? '/admin/orders' : `/admin/orders?status=${st}`}
              className={`px-3 py-1.5 rounded-lg capitalize transition-colors ${
                (!status && st === 'all') || status === st
                  ? 'bg-[#681C2D] text-white font-semibold'
                  : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
              }`}
            >
              {st}
            </Link>
          ))}
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white border border-[#EDE4D6] rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="adm-table w-full text-left text-xs">
            <thead>
              <tr className="bg-[#FAF7F0] border-b border-[#EDE4D6] text-stone-600 font-semibold">
                <th className="p-4">Order Number</th>
                <th className="p-4">Date</th>
                <th className="p-4">Customer</th>
                <th className="p-4">Destination</th>
                <th className="p-4">Total</th>
                <th className="p-4">Payment</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE4D6]">
              {orders.map((o: any) => {
                const addr = typeof o.shipping_address === 'object' ? o.shipping_address : {};
                return (
                  <tr key={o.id} className="hover:bg-[#FAF7F0] transition-colors">
                    <td data-label="Order Number" className="adm-primary p-4 font-mono font-bold text-[#681C2D]">#{o.order_number}</td>
                    <td data-label="Date" className="p-4 text-stone-500">
                      {new Date(o.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </td>
                    <td data-label="Customer" className="p-4">
                      <p className="font-semibold text-stone-900">{o.profiles?.name || addr.fullName || addr.name || addr.contact?.name || 'Customer'}</p>
                      <p className="text-[10px] text-stone-500">{o.profiles?.phone || addr.phone || addr.contact?.phone || ''}</p>
                    </td>
                    <td data-label="Destination" className="p-4 text-stone-600">
                      {addr.city ? `${addr.city}, ${addr.state || ''}` : '—'}
                    </td>
                    <td data-label="Total" className="p-4 font-bold text-stone-900">₹{Number(o.grand_total).toLocaleString('en-IN')}</td>
                    <td data-label="Payment" className={`p-4 uppercase text-[10px] font-bold ${o.payment_status === 'paid' ? 'text-emerald-700' : 'text-amber-700'}`}>
                      {o.payment_status}
                    </td>
                    <td data-label="Status" className="p-4">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${ORDER_STATUS_COLORS[o.status] || 'bg-stone-100'}`}>
                        {ORDER_STATUS_LABELS[o.status] || o.status}
                      </span>
                    </td>
                    <td data-label="Actions" className="adm-actions p-4 text-right">
                      <Link
                        href={`/admin/orders/${o.id}`}
                        className="bg-[#681C2D] hover:bg-[#8B2B3F] text-white px-3 py-1.5 rounded text-xs font-semibold inline-block"
                      >
                        Manage
                      </Link>
                    </td>
                  </tr>
                );
              })}
              {orders.length === 0 && (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-stone-400">
                    No orders match your filter criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <Pager page={page} pageSize={PAGE_SIZE} total={total} basePath="/admin/orders" params={{ status, search }} />
      </div>
    </div>
  );
}
