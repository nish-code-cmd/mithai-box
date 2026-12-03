import sharp from 'sharp';
import { nanoid } from 'nanoid';
import { getAdminClient } from '@/lib/supabase/admin';
import { storageLocationFromUrl } from './validation';

export * from './validation';

export type PublicBucket = 'product-images' | 'category-images';
export type Bucket = PublicBucket | 'custom-designs';

const BUCKET_CONFIG: Record<Bucket, { public: boolean; allowedMimeTypes: string[] }> = {
  'product-images': { public: true, allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif'] },
  'category-images': { public: true, allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif'] },
  'custom-designs': {
    public: false,
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml', 'application/pdf'],
  },
};

/** Create any missing bucket (idempotent). The SQL migration normally does this; this is the safety net. */
export async function ensureBucket(bucket: Bucket): Promise<void> {
  const admin = getAdminClient();
  const { data } = await admin.storage.getBucket(bucket);
  if (data) return;
  const cfg = BUCKET_CONFIG[bucket];
  const { error } = await admin.storage.createBucket(bucket, {
    public: cfg.public,
    fileSizeLimit: 10 * 1024 * 1024,
    allowedMimeTypes: cfg.allowedMimeTypes,
  });
  if (error && !/already exists/i.test(error.message)) throw new Error(`Could not create bucket ${bucket}: ${error.message}`);
}

/**
 * Re-encode to WebP: auto-orients, strips EXIF/GPS metadata (sharp drops metadata unless asked to keep it),
 * and downsizes oversized photos without enlarging small ones.
 */
export async function optimizeImage(input: Buffer): Promise<{ buffer: Buffer; width: number; height: number }> {
  const { data, info } = await sharp(input, { failOn: 'error', limitInputPixels: 100_000_000 })
    .rotate()
    .resize({ width: 2400, height: 2400, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 82, effort: 4 })
    .toBuffer({ resolveWithObject: true });
  return { buffer: data, width: info.width, height: info.height };
}

async function uploadObject(bucket: Bucket, path: string, body: Buffer, contentType: string): Promise<void> {
  const admin = getAdminClient();
  let { error } = await admin.storage.from(bucket).upload(path, body, { contentType, upsert: false, cacheControl: '31536000' });
  if (error && /not found|does not exist/i.test(error.message)) {
    await ensureBucket(bucket);
    ({ error } = await admin.storage.from(bucket).upload(path, body, { contentType, upsert: false, cacheControl: '31536000' }));
  }
  if (error) throw new Error(`Upload failed: ${error.message}`);
}

/** Optimise an image and store it in a PUBLIC bucket. Returns its public URL. */
export async function uploadPublicImage(
  bucket: PublicBucket,
  folder: string,
  original: Buffer
): Promise<{ url: string; path: string; width: number; height: number; bytes: number }> {
  const { buffer, width, height } = await optimizeImage(original);
  const safeFolder = folder.replace(/[^a-zA-Z0-9/_-]/g, '').replace(/^\/+|\/+$/g, '') || 'misc';
  const path = `${safeFolder}/${Date.now()}-${nanoid(8)}.webp`;
  await uploadObject(bucket, path, buffer, 'image/webp');
  const { data } = getAdminClient().storage.from(bucket).getPublicUrl(path);
  return { url: data.publicUrl, path, width, height, bytes: buffer.length };
}

/** Store buyer artwork privately. Returns the storage path (admins get signed URLs on demand). */
export async function uploadPrivateArtwork(folder: string, body: Buffer, mime: string, ext: string): Promise<string> {
  const path = `${folder.replace(/[^a-zA-Z0-9/_-]/g, '')}/${Date.now()}-${nanoid(10)}.${ext}`;
  await uploadObject('custom-designs', path, body, mime);
  return path;
}

export async function signedArtworkUrl(path: string, expiresInSeconds = 600): Promise<string | null> {
  const { data, error } = await getAdminClient().storage.from('custom-designs').createSignedUrl(path, expiresInSeconds);
  return error ? null : data.signedUrl;
}

/** Delete the storage objects behind any Supabase Storage URLs. Non-storage URLs (e.g. /images/...) are ignored. */
export async function deleteStorageObjects(urls: string[]): Promise<void> {
  const byBucket = new Map<string, string[]>();
  for (const url of urls) {
    const loc = storageLocationFromUrl(url);
    if (!loc) continue;
    byBucket.set(loc.bucket, [...(byBucket.get(loc.bucket) ?? []), loc.path]);
  }
  const admin = getAdminClient();
  for (const [bucket, paths] of byBucket) {
    const { error } = await admin.storage.from(bucket).remove(paths);
    if (error) console.error(`[Storage] failed to remove from ${bucket}:`, error.message);
  }
}
