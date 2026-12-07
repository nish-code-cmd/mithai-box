import React from 'react';
import Link from 'next/link';
import { getAdminClient } from '@/lib/supabase/admin';
import { Plus, Search } from 'lucide-react';
import ProductRowActions from '@/components/admin/ProductRowActions';
import { safeSearch } from '@/lib/api';
import { redirect } from 'next/navigation';
import Pager from '@/components/admin/Pager';
import { parsePage, totalPagesFor } from '@/lib/pagination';

const PAGE_SIZE = 10;

export const dynamic = 'force-dynamic';

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; category?: string; status?: string; page?: string }>;
}) {
  const { search, category, status: statusParam, page: pageParam } = await searchParams;
  const status = ['active', 'draft', 'out'].includes(statusParam ?? '') ? statusParam : '';
  const page = parsePage(pageParam);

  const adminClient = getAdminClient();

  let query = adminClient
    .from('products')
    .select('*, categories(id, name, slug)', { count: 'exact' })
    .order('created_at', { ascending: false });

  if (category) {
    query = query.eq('category_id', category);
  }
  if (status === 'active') query = query.eq('is_active', true);
  if (status === 'draft') query = query.eq('is_active', false);
  if (status === 'out') query = query.lte('stock', 0);
  if (search) {
    const term = safeSearch(search);
    if (term) query = query.or(`name.ilike.%${term}%,sku.ilike.%${term}%`);
  }

  const [productsRes, categoriesRes, allRes] = await Promise.all([
    query.range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1),
    adminClient.from('categories').select('id, name, slug').order('name'),
    adminClient.from('products').select('is_active, stock, low_stock_threshold'),
  ]);

  const products = productsRes.data || [];
  const all = allRes.data || [];
  const counts = {
    all: all.length,
    active: all.filter((p: any) => p.is_active).length,
    draft: all.filter((p: any) => !p.is_active).length,
    out: all.filter((p: any) => Number(p.stock) <= 0).length,
  };
  const categories = categoriesRes.data || [];
  const total = productsRes.count ?? products.length;
  const totalPages = totalPagesFor(total, PAGE_SIZE);
  if (page > totalPages) redirect(`/admin/products?${new URLSearchParams({ ...(search ? { search } : {}), ...(category ? { category } : {}), ...(status ? { status } : {}), ...(totalPages > 1 ? { page: String(totalPages) } : {}) })}`);

  return (
    <div className="p-4 sm:p-6 lg:p-10 space-y-5 sm:space-y-6 max-w-7xl mx-auto w-full">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#24211F]">Product Catalog</h1>
          <p className="text-xs text-stone-500 mt-1">Manage all packaging products, pricing, and variants</p>
        </div>
        <Link
          href="/admin/products/new"
          className="bg-[#681C2D] hover:bg-[#8B2B3F] text-white px-4 py-2.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors self-start"
        >
          <Plus size={16} /> Add Product
        </Link>
      </div>

      <nav aria-label="Product status" className="flex flex-wrap gap-2">
        {([['', 'All', counts.all], ['active', 'Live', counts.active], ['draft', 'Drafts', counts.draft], ['out', 'Out of stock', counts.out]] as const).map(([key, label, n]) => {
          const on = status === key;
          const qs = new URLSearchParams({ ...(search ? { search } : {}), ...(category ? { category } : {}), ...(key ? { status: key } : {}) }).toString();
          return (
            <Link key={label} href={`/admin/products${qs ? `?${qs}` : ''}`} aria-current={on ? 'page' : undefined} className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-4 text-xs font-semibold transition ${on ? 'border-[#681C2D] bg-[#681C2D] text-white' : 'border-[#EDE4D6] bg-white text-stone-600 hover:bg-[#FAF7F0]'}`}>
              {label}<span className={`rounded-full px-1.5 text-[10px] ${on ? 'bg-white/20' : 'bg-stone-100 text-stone-500'}`}>{n}</span>
            </Link>
          );
        })}
      </nav>

      {/* Filter and Search Bar */}
      <div className="bg-white border border-[#EDE4D6] rounded-2xl p-3 sm:p-4 shadow-sm flex flex-col sm:flex-row gap-3 sm:gap-4 sm:items-center justify-between">
        <form method="GET" className="relative w-full sm:w-80">
          {status && <input type="hidden" name="status" value={status} />}
          {category && <input type="hidden" name="category" value={category} />}
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
          <input
            type="search"
            name="search"
            defaultValue={search || ''}
            placeholder="Search by box name or SKU..."
            className="w-full pl-9 pr-4 py-2.5 sm:py-2 border border-[#EDE4D6] rounded-lg text-base sm:text-xs focus:border-[#681C2D] focus:outline-none focus:ring-2 focus:ring-[#681C2D]/15"
          />
        </form>

        <form method="GET" className="flex flex-wrap items-center gap-2 text-xs text-stone-600 w-full sm:w-auto sm:justify-end">
          {search && <input type="hidden" name="search" value={search} />}
          {status && <input type="hidden" name="status" value={status} />}
          <span>Category:</span>
          <select
            name="category"
            defaultValue={category || ''}
            className="min-w-0 flex-1 sm:flex-none px-3 py-2 sm:py-1.5 border border-[#EDE4D6] rounded-lg bg-white text-base sm:text-xs"
          >
            <option value="">All Categories</option>
            {categories.map((c: any) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <button type="submit" className="px-3 py-1.5 bg-[#FAF7F0] border border-[#EDE4D6] rounded-lg text-xs font-semibold hover:bg-[#EDE4D6]">
            Filter
          </button>
        </form>
      </div>

      {/* Products Table */}
      <div className="bg-white border border-[#EDE4D6] rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="adm-table w-full text-left text-xs">
            <thead>
              <tr className="bg-[#FAF7F0] border-b border-[#EDE4D6] text-stone-600 font-semibold">
                <th className="p-4">Product</th>
                <th className="p-4">SKU</th>
                <th className="p-4">Category</th>
                <th className="p-4">Base Price</th>
                <th className="p-4">MOQ</th>
                <th className="p-4">Stock</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE4D6]">
              {products.length > 0 ? (
                products.map((p: any) => {
                  const firstImg = Array.isArray(p.images) && p.images.length > 0 ? p.images[0] : null;
                  const imgUrl = typeof firstImg === 'string' ? firstImg : firstImg?.url;

                  return (
                    <tr key={p.id} className="hover:bg-[#FAF7F0] transition-colors">
                      <td data-label="Product" className="adm-primary p-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded bg-[#FAF7F0] border border-[#EDE4D6] overflow-hidden flex-shrink-0 flex items-center justify-center text-[10px] text-stone-400">
                            {imgUrl ? (
                              <img src={imgUrl} alt="" className="w-full h-full object-cover" />
                            ) : (
                              'Box'
                            )}
                          </div>
                          <div>
                            <p className="font-semibold text-stone-900">{p.name}{p.is_sample && <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 align-middle text-[10px] font-bold uppercase tracking-wide text-amber-800">Sample</span>}</p>
                            <p className="text-[10px] text-stone-500">{p.unit || 'piece'}</p>
                          </div>
                        </div>
                      </td>
                      <td data-label="SKU" className="p-4 font-mono font-medium text-stone-600">{p.sku || '—'}</td>
                      <td data-label="Category" className="p-4 font-medium text-stone-700">{p.categories?.name || '—'}</td>
                      <td data-label="Base Price" className="p-4 font-bold text-[#681C2D]">₹{Number(p.base_price).toLocaleString('en-IN')}</td>
                      <td data-label="MOQ" className="p-4 font-medium">{p.min_order_qty} pcs</td>
                      <td data-label="Stock" className="p-4 font-medium">
                        {Number(p.stock) <= 0 ? <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700">Out of stock</span>
                          : Number(p.stock) <= Number(p.low_stock_threshold ?? 0) ? <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800">Low · {p.stock}</span>
                          : p.stock}
                      </td>
                      <td data-label="Status" className="p-4">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${p.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-stone-100 text-stone-500'}`}>
                          {p.is_active ? 'Live' : 'Draft'}
                        </span>
                      </td>
                      <td data-label="Actions" className="adm-actions p-4 text-right">
                        <ProductRowActions id={p.id} slug={p.slug} active={!!p.is_active} />
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-stone-400">
                    {search || category || status ? 'No products match these filters.' : 'No products yet. Click Add Product to create your first one.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <Pager page={page} pageSize={PAGE_SIZE} total={total} basePath="/admin/products" params={{ search, category, status }} />
      </div>
    </div>
  );
}
