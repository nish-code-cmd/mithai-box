import { NextRequest, NextResponse } from 'next/server';
import { uploadPrivateArtwork, validateUpload } from '@/lib/storage';
import { consumePersistentRateLimit } from '@/lib/security/rate-limit';
import { getClientIp, isTrustedMutation } from '@/lib/security/request';

// Buyer artwork: raster images and PDF only (no SVG — it can carry scripts), max 10MB, private bucket.
const BUYER_ARTWORK_MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'application/pdf'] as const;
const EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/avif': 'avif', 'application/pdf': 'pdf' };

export async function POST(request: NextRequest) {
  try {
    if (!isTrustedMutation(request)) return NextResponse.json({ success: false, error: 'Invalid request origin' }, { status: 403 });
    const rl = await consumePersistentRateLimit({ namespace: 'artwork-upload', identifier: getClientIp(request), limit: 10, windowMs: 60 * 60 * 1000 });
    if (!rl.allowed) return NextResponse.json({ success: false, error: 'Too many uploads. Please try again later.' }, { status: 429 });

    const form = await request.formData().catch(() => null);
    const file = form?.get('file');
    if (!(file instanceof File)) return NextResponse.json({ success: false, error: 'No file provided' }, { status: 400 });

    const bytes = new Uint8Array(await file.arrayBuffer());
    const check = validateUpload({ declaredMime: file.type, size: file.size, bytes }, BUYER_ARTWORK_MIME);
    if (!check.ok) return NextResponse.json({ success: false, error: check.error }, { status: check.status });

    const path = await uploadPrivateArtwork('enquiries', Buffer.from(bytes), check.mime, EXT[check.mime]);
    return NextResponse.json({ success: true, data: { path, name: file.name.slice(0, 120), size: file.size } }, { status: 201 });
  } catch (err) {
    console.error('[Artwork upload]', err);
    return NextResponse.json({ success: false, error: 'Upload failed. Please try again.' }, { status: 500 });
  }
}
