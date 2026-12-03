import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { createClient } from '@/lib/supabase/server';
import { ProductCard } from '@/components/product/ProductCard';
import { redirect } from 'next/navigation';
import { ChevronRight, ChevronLeft, SlidersHorizontal, Search, AlertTriangle } from 'lucide-react';
import { CATEGORIES, BUSINESS } from '@/lib/constants';
import { safeSearch } from '@/lib/api';
import { JsonLd } from '@/components/seo/JsonLd';
import { breadcrumbJsonLd } from '@/lib/seo';
import { PREVIEW_ENABLED, previewList } from '@/lib/sample-catalog';

interface ProductsPageProps {
  searchParams: Promise<{ category?: string; sort?: string; page?: string; search?: string }>;
}

const SORTS = [
  { key: 'newest', label: 'Newest' },
  { key: 'popular', label: 'Popular' },
  { key: 'price_asc', label: 'Price: Low to High' },
  { key: 'price_desc', label: 'Price: High to Low' },
] as const;
const PAGE_SIZE = 9; // 3 x 3 grid on desktop; numbered pages, not infinite scroll

/** Page numbers to show: always first, last and a window around the current page, with gaps as null. */
function pageWindow(current: number, last: number): (number | null)[] {
  const keep = new Set([1, last, current - 1, current, current + 1]);
  const nums = [...keep].filter((n) => n >= 1 && n <= last).sort((a, b) => a - b);
  const out: (number | null)[] = [];
  nums.forEach((n, i) => { if (i > 0 && n - nums[i - 1] > 1) out.push(null); out.push(n); });
  return out;
}

/** Build a /products URL that keeps every active filter (previously search was lost when sorting or paging). */
function href(base: { category?: string; sort?: string; search?: string }, over: Record<string, string | undefined>) {
  const q = new URLSearchParams();
  const merged = { ...base, ...over } as Record<string, string | undefined>;
  for (const [k, v] of Object.entries(merged)) if (v && !(k === 'sort' && v === 'newest') && !(k === 'page' && v === '1')) q.set(k, v);
  const s = q.toString();
  return `/products${s ? `?${s}` : ''}`;
}

export async function generateMetadata({ searchParams }: ProductsPageProps): Promise<Metadata> {
  const { category } = await searchParams;
  const matched = category ? CATEGORIES.find((c) => c.slug === category) : null;
  if (matched) {
    return {
      title: `${matched.name} Manufacturer — Wholesale & Custom`,
      description: `${matched.name} made by ${BUSINESS.manufacturer}, Mirzapur. Direct factory pricing, bulk slabs and custom branding.`,
      alternates: { canonical: `/categories/${matched.slug}` },
    };
  }
  return {
    title: 'Packaging Products — Mithai, Dry Fruit & Gift Boxes',
    description: `Browse mithai boxes, sweet boxes, dry fruit boxes, chocolate boxes, cake boxes, wedding and gift packaging from ${BUSINESS.manufacturer}, Mirzapur. Direct manufacturer pricing.`,
    alternates: { canonical: '/products' },
  };
}

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const params = await searchParams;
  const categorySlug = params.category && /^[a-z0-9-]{1,80}$/.test(params.category) ? params.category : undefined;
  const sort = SORTS.some((s) => s.key === params.sort) ? (params.sort as string) : 'newest';
  const page = Math.min(500, Math.max(1, parseInt(params.page || '1', 10) || 1));
  const search = params.search ? safeSearch(params.search) : '';
  const offset = (page - 1) * PAGE_SIZE;
  const base = { category: categorySlug, sort, search: search || undefined };

  const supabase = await createClient();

  // Categories come from the database (falls back to the built-in list only if the table can't be read).
  const { data: dbCats, error: catsError } = await supabase.from('categories').select('id, name, slug, description').eq('is_active', true).order('sort_order').order('name');
  if (catsError) console.error('[products] categories query failed:', catsError.message);
  const categories: { name: string; slug: string }[] = dbCats && dbCats.length ? dbCats : CATEGORIES.map((c) => ({ name: c.name, slug: c.slug }));
  const currentCategory = categorySlug ? (dbCats ?? []).find((c: any) => c.slug === categorySlug) ?? null : null;
  const unknownCategory = !!categorySlug && !currentCategory;

  let products: any[] = [];
  let total = 0;
  let loadError = false;

  if (!unknownCategory) {
    let query = supabase.from('products').select('*, categories(id, name, slug)', { count: 'exact' }).eq('is_active', true);
    if (currentCategory) query = query.eq('category_id', (currentCategory as any).id);
    if (search) query = query.or(`name.ilike.%${search}%,description.ilike.%${search}%,sku.ilike.%${search}%`);
    if (sort === 'price_asc') query = query.order('base_price', { ascending: true });
    else if (sort === 'price_desc') query = query.order('base_price', { ascending: false });
    else if (sort === 'popular') query = query.order('is_bestseller', { ascending: false }).order('is_featured', { ascending: false }).order('created_at', { ascending: false });
    else query = query.order('created_at', { ascending: false });

    const { data, count, error } = await query.range(offset, offset + PAGE_SIZE - 1);
    if (error) {
      // Surface real failures instead of silently rendering "0 of 0 products".
      console.error('[products] listing query failed:', error.message, error.code);
      loadError = true;
    } else {
      products = data ?? [];
      total = count ?? 0;
    }
  }
  // Local development only: when the database is unreachable/unmigrated/empty, show the bundled sample catalogue so the
  // storefront can still be designed and tested. Never active in production builds.
  let previewReason = '';
  if (PREVIEW_ENABLED && !unknownCategory && (loadError || (total === 0 && !search && !categorySlug))) {
    previewReason = loadError ? 'the products query failed (see the terminal for the exact error)' : 'the products table is empty (run pnpm seed)';
    const pv = previewList({ category: categorySlug, search, sort, offset, limit: PAGE_SIZE });
    products = pv.items; total = pv.total; loadError = false;
  }
  const totalPages = Math.ceil(total / PAGE_SIZE);
  // A page number beyond the last page (old link, filter change) goes to the last real page.
  if (page > 1 && totalPages > 0 && page > totalPages) redirect(href(base, { page: String(totalPages) }));
  const heading = currentCategory ? (currentCategory as any).name : search ? `Results for “${search}”` : 'Packaging Catalog';

  return (
    <div className="bg-[#FAF7F0] min-h-screen py-10">
      <JsonLd data={breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Products', path: '/products' }, ...(currentCategory ? [{ name: (currentCategory as any).name, path: `/categories/${categorySlug}` }] : [])])} />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-stone-500 mb-6">
          <Link href="/" className="hover:text-[#681C2D]">Home</Link>
          <ChevronRight size={12} aria-hidden />
          <span className="text-[#24211F] font-medium">{currentCategory ? (currentCategory as any).name : 'All Packaging'}</span>
        </nav>

        <div className="mb-8">
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#681C2D]">{heading}</h1>
          <p className="text-sm text-stone-600 mt-1">
            {(currentCategory as any)?.description || 'Browse our range of premium mithai boxes, sweet packaging, dry fruit containers and festive hampers.'}
          </p>
        </div>

        {previewReason && (
          <div role="note" className="mb-6 flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <AlertTriangle size={17} className="mt-0.5 shrink-0" aria-hidden />
            <span><strong>Preview catalogue (local development only).</strong> Showing built-in sample products because {previewReason}. Run <code className="rounded bg-amber-100 px-1">pnpm run diagnose</code>, then <code className="rounded bg-amber-100 px-1">pnpm seed</code> to load them into your database. Cart and checkout need real database products.</span>
          </div>
        )}

        <form action="/products" method="get" role="search" className="mb-6 flex gap-2">
          {categorySlug && <input type="hidden" name="category" value={categorySlug} />}
          {sort !== 'newest' && <input type="hidden" name="sort" value={sort} />}
          <label htmlFor="product-search" className="sr-only">Search products</label>
          <input id="product-search" name="search" defaultValue={search} maxLength={80} placeholder="Search boxes, e.g. 12 cavity, dry fruit…" className="flex-1 rounded-lg border border-[#EDE4D6] bg-white px-4 py-2.5 text-sm outline-none focus:border-[#681C2D] focus:ring-2 focus:ring-[#681C2D]/15" />
          <button type="submit" className="inline-flex items-center gap-2 rounded-lg bg-[#681C2D] px-5 text-sm font-semibold text-white hover:bg-[#4A1420] active:scale-[0.98]"><Search size={16} aria-hidden /><span className="hidden sm:inline">Search</span></button>
        </form>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          <aside className="lg:col-span-1 space-y-6" aria-label="Filters">
            <div className="bg-white border border-[#EDE4D6] rounded-xl p-5">
              <h2 className="text-xs font-bold text-[#681C2D] uppercase tracking-wider mb-4 flex items-center gap-2"><SlidersHorizontal size={14} aria-hidden /> Categories</h2>
              <div className="flex gap-2 overflow-x-auto pb-1 lg:block lg:space-y-1 lg:overflow-visible lg:pb-0">
                <Link href={href({ search: base.search, sort: base.sort }, {})} aria-current={!categorySlug ? 'page' : undefined} className={`whitespace-nowrap block px-3.5 py-2.5 rounded-lg text-sm transition-colors ${!categorySlug ? 'bg-[#681C2D] text-white font-semibold' : 'text-stone-700 hover:bg-[#FAF7F0]'}`}>All Categories</Link>
                {categories.map((cat) => (
                  <Link key={cat.slug} href={href(base, { category: cat.slug, page: undefined })} aria-current={categorySlug === cat.slug ? 'page' : undefined} className={`whitespace-nowrap block px-3.5 py-2.5 rounded-lg text-sm transition-colors ${categorySlug === cat.slug ? 'bg-[#681C2D] text-white font-semibold' : 'text-stone-700 hover:bg-[#FAF7F0]'}`}>{cat.name}</Link>
                ))}
              </div>
            </div>
            <div className="bg-[#681C2D] text-white rounded-xl p-5 space-y-3">
              <h3 className="font-display text-lg font-bold text-[#C6A46A]">Wholesale Enquiries</h3>
              <p className="text-xs text-[#EDE4D6] leading-relaxed">Need 500+ units or custom foil printing with your shop branding?</p>
              <Link href="/wholesale" className="inline-block bg-[#C6A46A] hover:bg-[#d4b57e] text-[#24211F] text-xs font-semibold px-4 py-2 rounded transition-colors">Request Bulk Quote →</Link>
            </div>
          </aside>

          <section id="product-list" className="lg:col-span-3 scroll-mt-28" aria-label="Products">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#EDE4D6] rounded-xl p-4 mb-6">
              <p className="text-xs text-stone-500" aria-live="polite">
                {loadError ? 'Products unavailable' : <>Showing <strong className="text-stone-800">{products.length}</strong> of <strong className="text-stone-800">{total}</strong> products</>}
              </p>
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="text-stone-500 mr-1">Sort by:</span>
                {SORTS.map((s) => (
                  <Link key={s.key} href={href(base, { sort: s.key, page: undefined })} aria-current={sort === s.key ? 'true' : undefined} className={`px-2.5 py-1 rounded transition-colors ${sort === s.key ? 'bg-[#681C2D] text-white' : 'text-stone-600 hover:bg-stone-100'}`}>{s.label}</Link>
                ))}
              </div>
            </div>

            {loadError ? (
              <div role="alert" className="bg-white border border-rose-200 rounded-xl p-10 text-center">
                <AlertTriangle className="mx-auto mb-3 text-rose-600" size={28} aria-hidden />
                <p className="font-display text-xl text-[#24211F] mb-1">We couldn’t load products right now</p>
                <p className="text-sm text-stone-600 mb-5">Please refresh in a moment. If this keeps happening, contact us.</p>
                <Link href="/products" className="bg-[#681C2D] text-white px-5 py-2 rounded text-xs font-semibold">Try again</Link>
              </div>
            ) : products.length > 0 ? (
              <div className="grid grid-cols-1 min-[480px]:grid-cols-2 xl:grid-cols-3 gap-5 sm:gap-6">
                {products.map((product: any) => <ProductCard key={product.id} product={product} />)}
              </div>
            ) : (
              <div className="bg-white border border-[#EDE4D6] rounded-xl p-12 text-center text-stone-500">
                <p className="font-display text-xl text-[#24211F] mb-2">{unknownCategory ? 'Category not found' : 'No products found'}</p>
                <p className="text-sm mb-6">{unknownCategory ? 'That category does not exist.' : search || categorySlug ? 'Try another category or clear your search.' : 'New products are on their way — meanwhile you can request a custom quote.'}</p>
                <Link href="/products" className="bg-[#681C2D] text-white px-5 py-2 rounded text-xs font-semibold">Reset filters</Link>
              </div>
            )}

            {totalPages > 1 && (
              <nav aria-label="Pagination" className="mt-10 flex flex-col items-center gap-3">
                <p className="text-xs text-stone-500">Page <strong className="text-stone-800">{page}</strong> of <strong className="text-stone-800">{totalPages}</strong></p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {page > 1 ? (
                    <Link href={`${href(base, { page: String(page - 1) })}#product-list`} rel="prev" className="inline-flex h-10 items-center gap-1 rounded-lg border border-[#EDE4D6] bg-white px-3 text-xs font-semibold text-stone-700 transition-colors hover:bg-[#FAF7F0]"><ChevronLeft size={15} aria-hidden />Previous</Link>
                  ) : (
                    <span aria-disabled="true" className="inline-flex h-10 items-center gap-1 rounded-lg border border-[#EDE4D6] bg-white px-3 text-xs font-semibold text-stone-300"><ChevronLeft size={15} aria-hidden />Previous</span>
                  )}
                  {pageWindow(page, totalPages).map((n, i) => n === null ? (
                    <span key={`gap-${i}`} aria-hidden className="px-1 text-stone-400">…</span>
                  ) : (
                    <Link key={n} href={`${href(base, { page: String(n) })}#product-list`} aria-current={page === n ? 'page' : undefined} aria-label={`Page ${n}`} className={`flex h-10 w-10 items-center justify-center rounded-lg text-xs font-semibold transition-colors ${page === n ? 'bg-[#681C2D] text-white' : 'border border-[#EDE4D6] bg-white text-stone-700 hover:bg-[#FAF7F0]'}`}>{n}</Link>
                  ))}
                  {page < totalPages ? (
                    <Link href={`${href(base, { page: String(page + 1) })}#product-list`} rel="next" className="inline-flex h-10 items-center gap-1 rounded-lg border border-[#EDE4D6] bg-white px-3 text-xs font-semibold text-stone-700 transition-colors hover:bg-[#FAF7F0]">Next<ChevronRight size={15} aria-hidden /></Link>
                  ) : (
                    <span aria-disabled="true" className="inline-flex h-10 items-center gap-1 rounded-lg border border-[#EDE4D6] bg-white px-3 text-xs font-semibold text-stone-300">Next<ChevronRight size={15} aria-hidden /></span>
                  )}
                </div>
              </nav>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
