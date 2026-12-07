/**
 * Product images
 * POST   — upload one image (multipart `image` or `file`), append to products.images
 * PATCH  — { images: string[] } reorder / set cover (first = cover); must be a permutation of current images
 * DELETE — { imageUrl } remove from Postgres AND delete the object from Supabase Storage
 */
import { NextRequest, NextResponse } from 'next/server';
import { guardAdmin } from '@/lib/auth/admin-guard';
import { getAdminClient } from '@/lib/supabase/admin';
import { deleteStorageObjects, uploadPublicImage, validateUpload } from '@/lib/storage';
import { revalidateStorefront } from '@/lib/revalidate';

export const runtime = 'nodejs';

type Params = { params: Promise<{ id: string }> };
const MAX_IMAGES = 12;

async function loadImages(id: string): Promise<string[] | null> {
  const { data } = await getAdminClient().from('products').select('images').eq('id', id).maybeSingle();
  if (!data) return null;
  return Array.isArray(data.images) ? data.images : [];
}

export async function POST(request: NextRequest, { params }: Params) {
  const g = await guardAdmin(request);
  if (!g.ok) return g.response;
  const { id } = await params;

  try {
    const current = await loadImages(id);
    if (!current) return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    if (current.length >= MAX_IMAGES) return NextResponse.json({ error: `A product can have at most ${MAX_IMAGES} images` }, { status: 400 });

    const form = await request.formData();
    const file = form.get('image') ?? form.get('file');
    if (!(file instanceof File)) return NextResponse.json({ error: 'No image file provided' }, { status: 400 });

    const bytes = new Uint8Array(await file.arrayBuffer());
    const check = validateUpload({ declaredMime: file.type, size: file.size, bytes });
    if (!check.ok) return NextResponse.json({ error: check.error }, { status: check.status });

    const uploaded = await uploadPublicImage('product-images', `products/${id}`, Buffer.from(bytes));
    const images = [...current, uploaded.url];
    const { error } = await getAdminClient().from('products').update({ images, updated_at: new Date().toISOString() }).eq('id', id);
    if (error) {
      await deleteStorageObjects([uploaded.url]); // don't orphan the object
      return NextResponse.json({ error: 'Failed to update product images' }, { status: 500 });
    }
    revalidateStorefront();
    return NextResponse.json({ success: true, image: { url: uploaded.url }, images }, { status: 201 });
  } catch (err) {
    console.error('[Admin Product Images POST]', err);
    return NextResponse.json({ error: 'Image upload failed' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest, { params }: Params) {
  const g = await guardAdmin(request);
  if (!g.ok) return g.response;
  const { id } = await params;

  try {
    const body = await request.json().catch(() => null);
    const next: unknown = body?.images;
    if (!Array.isArray(next) || next.some((u) => typeof u !== 'string')) {
      return NextResponse.json({ error: 'images must be an array of URLs' }, { status: 400 });
    }
    const current = await loadImages(id);
    if (!current) return NextResponse.json({ error: 'Product not found' }, { status: 404 });

    const same = next.length === current.length && [...next].sort().join('\n') === [...current].sort().join('\n');
    if (!same) return NextResponse.json({ error: 'images must contain exactly the product\'s current images' }, { status: 400 });

    const { error } = await getAdminClient().from('products').update({ images: next, updated_at: new Date().toISOString() }).eq('id', id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    revalidateStorefront();
    return NextResponse.json({ success: true, images: next });
  } catch (err) {
    console.error('[Admin Product Images PATCH]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: Params) {
  const g = await guardAdmin(request);
  if (!g.ok) return g.response;
  const { id } = await params;

  try {
    const body = await request.json().catch(() => null);
    const imageUrl: unknown = body?.imageUrl;
    if (typeof imageUrl !== 'string' || !imageUrl) return NextResponse.json({ error: 'imageUrl is required' }, { status: 400 });

    const current = await loadImages(id);
    if (!current) return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    if (!current.includes(imageUrl)) return NextResponse.json({ error: 'Image not found on this product' }, { status: 404 });

    const images = current.filter((u) => u !== imageUrl);
    const { error } = await getAdminClient().from('products').update({ images, updated_at: new Date().toISOString() }).eq('id', id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    await deleteStorageObjects([imageUrl]);
    revalidateStorefront();
    return NextResponse.json({ success: true, images });
  } catch (err) {
    console.error('[Admin Product Images DELETE]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
