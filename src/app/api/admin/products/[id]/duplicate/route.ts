/**
 * POST /api/admin/products/[id]/duplicate — copies a product as an inactive draft (no images: they belong to the original).
 */
import { NextRequest, NextResponse } from 'next/server';
import { guardAdmin } from '@/lib/auth/admin-guard';
import { getAdminClient } from '@/lib/supabase/admin';
import { revalidateStorefront } from '@/lib/revalidate';

type Params = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, { params }: Params) {
  const g = await guardAdmin(request);
  if (!g.ok) return g.response;
  const { id } = await params;
  const db = getAdminClient();
  const { data: src } = await db.from('products').select('*').eq('id', id).maybeSingle();
  if (!src) return NextResponse.json({ error: 'Product not found' }, { status: 404 });

  const {
    id: _id, created_at: _c, updated_at: _u, images: _i, sku, slug, name, is_sample: _s, categories: _cat, ...rest
  } = src as Record<string, any>;
  const suffix = Math.random().toString(36).slice(2, 6);

  for (let attempt = 0; attempt < 3; attempt++) {
    const tag = attempt === 0 ? 'copy' : `copy-${suffix}${attempt}`;
    const { data, error } = await db
      .from('products')
      .insert({ ...rest, name: `${name} (Copy)`, slug: `${slug}-${tag}`.slice(0, 200), sku: sku ? `${sku}-${tag.toUpperCase()}`.slice(0, 60) : null, images: [], is_active: false, is_featured: false, is_bestseller: false, is_new_arrival: false })
      .select('id')
      .single();
    if (!error && data) {
      revalidateStorefront();
      return NextResponse.json({ product: data }, { status: 201 });
    }
    if (error?.code !== '23505') {
      console.error('[Admin Product duplicate]', error?.message);
      return NextResponse.json({ error: 'Could not duplicate the product' }, { status: 500 });
    }
  }
  return NextResponse.json({ error: 'Could not create a unique copy. Try again.' }, { status: 409 });
}
