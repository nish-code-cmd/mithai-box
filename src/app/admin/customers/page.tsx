import React from 'react';
import Link from 'next/link';
import { getAdminClient } from '@/lib/supabase/admin';
import { ArrowRight } from 'lucide-react';
import { redirect } from 'next/navigation';
import Pager from '@/components/admin/Pager';
import { parsePage, totalPagesFor } from '@/lib/pagination';

const PAGE_SIZE = 10;

export const dynamic = 'force-dynamic';

export default async function AdminCustomersPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const page = parsePage((await searchParams).page);
  const adminClient = getAdminClient();
  const { data: customersData, count } = await adminClient
    .from('profiles')
    .select('*', { count: 'exact' })
    .eq('role', 'customer')
    .order('created_at', { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);

  const customers = customersData || [];
  const total = count ?? customers.length;
  const totalPages = totalPagesFor(total, PAGE_SIZE);
  if (page > totalPages) redirect(totalPages > 1 ? `/admin/customers?page=${totalPages}` : '/admin/customers');

  return (
    <div className="p-4 sm:p-6 lg:p-10 space-y-5 sm:space-y-6 max-w-7xl mx-auto w-full">
      <div>
        <h1 className="font-display text-3xl font-bold text-[#24211F]">Customer Directory</h1>
        <p className="text-xs text-stone-500 mt-1">Review registered customers, accounts, and contact information</p>
      </div>

      <div className="bg-white border border-[#EDE4D6] rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="adm-table w-full text-left text-xs">
            <thead>
              <tr className="bg-[#FAF7F0] border-b border-[#EDE4D6] text-stone-600 font-semibold">
                <th className="p-4">Customer Name</th>
                <th className="p-4">Phone</th>
                <th className="p-4">Company</th>
                <th className="p-4">Role</th>
                <th className="p-4">Registered Date</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE4D6]">
              {customers.map((c: any) => (
                <tr key={c.id} className="hover:bg-[#FAF7F0] transition-colors">
                  <td data-label="Customer Name" className="adm-primary p-4 font-bold text-stone-900">
                    <Link href={`/admin/customers/${c.id}`} className="hover:text-[#681C2D]">
                      {c.name || 'Packaging Customer'}
                    </Link>
                  </td>
                  <td data-label="Phone" className="p-4 text-stone-600">{c.phone || '—'}</td>
                  <td data-label="Company" className="p-4 text-stone-600 font-medium">{c.company || '—'}</td>
                  <td data-label="Role" className="p-4 uppercase text-[10px] font-bold text-[#681C2D]">
                    {c.role}
                  </td>
                  <td data-label="Registered Date" className="p-4 text-stone-500">
                    {new Date(c.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </td>
                  <td data-label="Status" className="p-4">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${c.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                      {c.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td data-label="Action" className="adm-actions p-4 text-right">
                    <Link href={`/admin/customers/${c.id}`} className="text-[#681C2D] font-semibold hover:underline inline-flex items-center gap-1 text-[11px]">
                      View <ArrowRight size={12} />
                    </Link>
                  </td>
                </tr>
              ))}
              {customers.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-stone-400">
                    No customers registered yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <Pager page={page} pageSize={PAGE_SIZE} total={total} basePath="/admin/customers" />
      </div>
    </div>
  );
}
