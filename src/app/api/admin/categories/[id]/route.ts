import { NextRequest, NextResponse } from 'next/server';
import { guardAdmin } from '@/lib/auth/admin-guard';
import { getAdminClient } from '@/lib/supabase/admin';
import { slugify } from '@/lib/api';
import { deleteStorageObjects } from '@/lib/storage';
import { CategoryInputSchema } from '@/lib/admin-schemas';
import { revalidateStorefront } from '@/lib/revalidate';

type Params = { params: Promise<{ id: string }> };

export async function PUT(request: NextRequest, { params }: Params) {
  const g = await guardAdmin(request);
  if (!g.ok) return g.response;
  try {
    const { id } = await params;
    const parsed = CategoryInputSchema.partial().safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid input' }, { status: 400 });
    const b = parsed.data;

    const admin = getAdminClient();
    const { data: existing } = await admin.from('categories').select('id, image_url').eq('id', id).maybeSingle();
    if (!existing) return NextResponse.json({ error: 'Category not found' }, { status: 404 });

    const update: Record<string, unknown> = {};
    if (b.name !== undefined) update.name = b.name;
    if (b.slug !== undefined) update.slug = slugify(b.slug);
    if (b.description !== undefined) update.description = b.description;
    if (b.imageUrl !== undefined) update.image_url = b.imageUrl;
    if (b.sortOrder !== undefined) update.sort_order = b.sortOrder;
    if (b.isActive !== undefined) update.is_active = b.isActive;
    if (Object.keys(update).length === 0) return NextResponse.json({ error: 'Nothing to update' }, { status: 400 });

    const { data: category, error } = await admin.from('categories').update(update).eq('id', id).select().single();
    if (error) {
      if (error.code === '23505') return NextResponse.json({ error: 'A category with that slug already exists' }, { status: 409 });
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    // If the image was replaced or removed, delete the old storage object.
    if (b.imageUrl !== undefined && existing.image_url && existing.image_url !== b.imageUrl) {
      await deleteStorageObjects([existing.image_url]);
    }
    revalidateStorefront();
    return NextResponse.json({ category });
  } catch (err) {
    console.error('[Admin Category PUT]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/** Archive when the category still has products; delete (and clean up its image) when empty. */
export async function DELETE(request: NextRequest, { params }: Params) {
  const g = await guardAdmin(request);
  if (!g.ok) return g.response;
  try {
    const { id } = await params;
    const admin = getAdminClient();
    const { data: existing } = await admin.from('categories').select('id, image_url').eq('id', id).maybeSingle();
    if (!existing) return NextResponse.json({ error: 'Category not found' }, { status: 404 });

    const { count } = await admin.from('products').select('id', { count: 'exact', head: true }).eq('category_id', id);
    if ((count ?? 0) > 0) {
      await admin.from('categories').update({ is_active: false }).eq('id', id);
      revalidateStorefront();
      return NextResponse.json({ success: true, archived: true, message: 'Category has products, so it was archived instead of deleted.' });
    }
    const { error } = await admin.from('categories').delete().eq('id', id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    if (existing.image_url) await deleteStorageObjects([existing.image_url]);
    revalidateStorefront();
    return NextResponse.json({ success: true, deleted: true });
  } catch (err) {
    console.error('[Admin Category DELETE]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
