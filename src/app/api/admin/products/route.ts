/**
 * Admin Products API
 * GET  /api/admin/products — list (incl. inactive), search + category + active filters
 * POST /api/admin/products — create
 */
import { NextRequest, NextResponse } from 'next/server';
import { guardAdmin } from '@/lib/auth/admin-guard';
import { getAdminClient } from '@/lib/supabase/admin';
import { AdminProductSchema, parsePaging, safeSearch } from '@/lib/api';
import { normalizeTiers } from '@/lib/pricing';
import { friendlyIssue, productConsistencyError } from '@/lib/admin-errors';
import { revalidateStorefront } from '@/lib/revalidate';

export async function GET(request: NextRequest) {
  const g = await guardAdmin(request);
  if (!g.ok) return g.response;
  try {
    const sp = new URL(request.url).searchParams;
    const { page, limit, from, to } = parsePaging(sp);
    const search = sp.get('search');
    const category = sp.get('category');
    const status = sp.get('status'); // active | inactive

    let query = getAdminClient()
      .from('products')
      .select('*, categories(name, slug)', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(from, to);

    if (search) {
      const s = safeSearch(search);
      if (s) query = query.or(`name.ilike.%${s}%,sku.ilike.%${s}%`);
    }
    if (category) query = query.eq('category_id', category);
    if (status === 'active') query = query.eq('is_active', true);
    if (status === 'inactive') query = query.eq('is_active', false);

    const { data, error, count } = await query;
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    return NextResponse.json({
      products: data ?? [],
      total: count ?? 0,
      page,
      limit,
      totalPages: Math.ceil((count ?? 0) / limit),
    });
  } catch (err) {
    console.error('[Admin Products GET]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const g = await guardAdmin(request);
  if (!g.ok) return g.response;
  try {
    const body = await request.json().catch(() => null);
    const parsed = AdminProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: friendlyIssue(parsed.error.issues[0]) }, { status: 400 });
    }
    const input = parsed.data;
    const inconsistent = productConsistencyError(input);
    if (inconsistent) return NextResponse.json({ error: inconsistent }, { status: 400 });
    const row = { ...input, bulk_pricing_tiers: normalizeTiers(input.bulk_pricing_tiers) };

    const { data, error } = await getAdminClient().from('products').insert(row).select().single();
    if (error) {
      if (error.code === '23505') return NextResponse.json({ error: 'Product slug or SKU already exists' }, { status: 409 });
      console.error('[Admin Products POST] db:', error.message);
      return NextResponse.json({ error: 'Could not save the product. Please try again.' }, { status: 500 });
    }
    revalidateStorefront();
    return NextResponse.json({ product: data }, { status: 201 });
  } catch (err) {
    console.error('[Admin Products POST]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
