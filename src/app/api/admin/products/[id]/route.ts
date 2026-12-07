/**
 * Admin Product by ID
 * GET    /api/admin/products/[id]
 * PATCH  /api/admin/products/[id]  (whitelisted fields only)
 * DELETE /api/admin/products/[id]  (hard-delete when never ordered, otherwise archive)
 */
import { NextRequest, NextResponse } from 'next/server';
import { guardAdmin } from '@/lib/auth/admin-guard';
import { getAdminClient } from '@/lib/supabase/admin';
import { AdminProductSchema } from '@/lib/api';
import { normalizeTiers } from '@/lib/pricing';
import { deleteStorageObjects } from '@/lib/storage';
import { friendlyIssue, productConsistencyError } from '@/lib/admin-errors';
import { revalidateStorefront } from '@/lib/revalidate';

type Params = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, { params }: Params) {
  const g = await guardAdmin(request);
  if (!g.ok) return g.response;
  try {
    const { id } = await params;
    const { data, error } = await getAdminClient()
      .from('products')
      .select('*, categories(id, name, slug)')
      .eq('id', id)
      .maybeSingle();
    if (error || !data) return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    return NextResponse.json({ product: data });
  } catch (err) {
    console.error('[Admin Product GET]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest, { params }: Params) {
  const g = await guardAdmin(request);
  if (!g.ok) return g.response;
  try {
    const { id } = await params;
    const body = await request.json().catch(() => null);
    const parsed = AdminProductSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: friendlyIssue(parsed.error.issues[0]) }, { status: 400 });
    }
    const inconsistent = productConsistencyError(parsed.data);
    if (inconsistent) return NextResponse.json({ error: inconsistent }, { status: 400 });
    // Only fields that were actually sent (zod defaults would otherwise overwrite stored values).
    const sent = new Set(Object.keys(body as Record<string, unknown>));
    const update: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(parsed.data)) if (sent.has(k)) update[k] = v;
    if (update.bulk_pricing_tiers) update.bulk_pricing_tiers = normalizeTiers(update.bulk_pricing_tiers);
    update.updated_at = new Date().toISOString();

    const { data, error } = await getAdminClient().from('products').update(update).eq('id', id).select().single();
    if (error) {
      if (error.code === '23505') return NextResponse.json({ error: 'Product slug or SKU already exists' }, { status: 409 });
      console.error('[Admin Product PATCH] db:', error.message);
      return NextResponse.json({ error: 'Could not save the product. Please try again.' }, { status: 500 });
    }
    revalidateStorefront();
    return NextResponse.json({ product: data });
  } catch (err) {
    console.error('[Admin Product PATCH]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: Params) {
  const g = await guardAdmin(request);
  if (!g.ok) return g.response;
  try {
    const { id } = await params;
    const admin = getAdminClient();
    const { data: product } = await admin.from('products').select('id, images').eq('id', id).maybeSingle();
    if (!product) return NextResponse.json({ error: 'Product not found' }, { status: 404 });

    const { count } = await admin.from('order_items').select('id', { count: 'exact', head: true }).eq('product_id', id);
    if ((count ?? 0) > 0) {
      const { error } = await admin.from('products').update({ is_active: false, updated_at: new Date().toISOString() }).eq('id', id);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      revalidateStorefront();
      return NextResponse.json({ success: true, archived: true, message: 'Product has past orders, so it was archived instead of deleted.' });
    }

    const { error } = await admin.from('products').delete().eq('id', id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    await deleteStorageObjects(Array.isArray(product.images) ? product.images : []);
    revalidateStorefront();
    return NextResponse.json({ success: true, deleted: true });
  } catch (err) {
    console.error('[Admin Product DELETE]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
