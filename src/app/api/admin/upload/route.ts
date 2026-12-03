/**
 * POST /api/admin/upload — shared image upload for products + categories.
 * multipart/form-data: file (required), bucket = product-images | category-images, folder (optional)
 * Validates type (magic bytes) + size, optimises to WebP via sharp, stores in Supabase Storage.
 */
import { NextRequest, NextResponse } from 'next/server';
import { guardAdmin } from '@/lib/auth/admin-guard';
import { getAdminClient } from '@/lib/supabase/admin';
import { deleteStorageObjects, storageLocationFromUrl, uploadPublicImage, validateUpload, type PublicBucket } from '@/lib/storage';

export const runtime = 'nodejs';

const BUCKETS: PublicBucket[] = ['product-images', 'category-images'];

export async function POST(request: NextRequest) {
  const g = await guardAdmin(request);
  if (!g.ok) return g.response;

  try {
    const form = await request.formData();
    const file = form.get('file') ?? form.get('image');
    const bucketRaw = String(form.get('bucket') ?? 'product-images');
    const folder = String(form.get('folder') ?? '');

    if (!(file instanceof File)) return NextResponse.json({ success: false, error: 'No file provided' }, { status: 400 });
    if (!BUCKETS.includes(bucketRaw as PublicBucket)) {
      return NextResponse.json({ success: false, error: 'Invalid bucket' }, { status: 400 });
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    const check = validateUpload({ declaredMime: file.type, size: file.size, bytes });
    if (!check.ok) return NextResponse.json({ success: false, error: check.error }, { status: check.status });

    const bucket = bucketRaw as PublicBucket;
    const result = await uploadPublicImage(bucket, folder || (bucket === 'product-images' ? 'products' : 'categories'), Buffer.from(bytes));
    return NextResponse.json({ success: true, url: result.url, width: result.width, height: result.height, bytes: result.bytes }, { status: 201 });
  } catch (err) {
    console.error('[Admin Upload] Error:', err);
    return NextResponse.json({ success: false, error: 'Image upload failed' }, { status: 500 });
  }
}

/**
 * DELETE /api/admin/upload — { url } removes an uploaded image that was never saved (e.g. the admin
 * removed it from the "new product" form). Refuses when any product or category still references it.
 */
export async function DELETE(request: NextRequest) {
  const g = await guardAdmin(request);
  if (!g.ok) return g.response;
  try {
    const body = await request.json().catch(() => null);
    const url: unknown = body?.url;
    if (typeof url !== 'string' || !storageLocationFromUrl(url)) {
      return NextResponse.json({ success: false, error: 'Not a storage image URL' }, { status: 400 });
    }
    const loc = storageLocationFromUrl(url)!;
    if (!['product-images', 'category-images'].includes(loc.bucket)) {
      return NextResponse.json({ success: false, error: 'Invalid bucket' }, { status: 400 });
    }
    const admin = getAdminClient();
    const [prod, cat] = await Promise.all([
      admin.from('products').select('id', { count: 'exact', head: true }).contains('images', [url]),
      admin.from('categories').select('id', { count: 'exact', head: true }).eq('image_url', url),
    ]);
    if ((prod.count ?? 0) > 0 || (cat.count ?? 0) > 0) {
      return NextResponse.json({ success: false, error: 'Image is in use. Remove it from the product or category instead.' }, { status: 409 });
    }
    await deleteStorageObjects([url]);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('[Admin Upload DELETE]', err);
    return NextResponse.json({ success: false, error: 'Delete failed' }, { status: 500 });
  }
}
