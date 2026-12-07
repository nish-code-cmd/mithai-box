import { NextRequest, NextResponse } from 'next/server';
import { guardAdmin } from '@/lib/auth/admin-guard';
import { getAdminClient } from '@/lib/supabase/admin';
import { slugify } from '@/lib/api';
import { CategoryInputSchema } from '@/lib/admin-schemas';
import { revalidateStorefront } from '@/lib/revalidate';


export async function GET(request: NextRequest) {
  const g = await guardAdmin(request);
  if (!g.ok) return g.response;
  try {
    const admin = getAdminClient();
    const [cats, prods] = await Promise.all([
      admin.from('categories').select('*').order('sort_order', { ascending: true }),
      admin.from('products').select('category_id'),
    ]);
    if (cats.error) return NextResponse.json({ error: cats.error.message }, { status: 500 });

    const counts = new Map<string, number>();
    for (const p of prods.data ?? []) if (p.category_id) counts.set(p.category_id, (counts.get(p.category_id) ?? 0) + 1);

    return NextResponse.json({
      categories: (cats.data ?? []).map((c: any) => ({ ...c, product_count: counts.get(c.id) ?? 0 })),
    });
  } catch (err) {
    console.error('[Admin Categories GET]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const g = await guardAdmin(request);
  if (!g.ok) return g.response;
  try {
    const parsed = CategoryInputSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid input' }, { status: 400 });
    const b = parsed.data;
    const slug = slugify(b.slug || b.name);
    if (!slug) return NextResponse.json({ error: 'A valid slug is required' }, { status: 400 });

    const { data: category, error } = await getAdminClient()
      .from('categories')
      .insert({
        name: b.name,
        slug,
        description: b.description ?? null,
        image_url: b.imageUrl ?? null,
        sort_order: b.sortOrder ?? 0,
        is_active: b.isActive !== false,
      })
      .select()
      .single();
    if (error) {
      if (error.code === '23505') return NextResponse.json({ error: 'A category with that slug already exists' }, { status: 409 });
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    revalidateStorefront();
    return NextResponse.json({ category }, { status: 201 });
  } catch (err) {
    console.error('[Admin Categories POST]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
