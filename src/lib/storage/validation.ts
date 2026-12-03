/**
 * Pure upload validation (no I/O) so it can be unit-tested. We never trust the client-declared
 * MIME type alone: the file's magic bytes must agree with it.
 */
export const IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'] as const;
export type ImageMime = (typeof IMAGE_MIME_TYPES)[number];
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10MB

/** Buyer artwork may additionally be SVG or PDF (stored privately, never rendered inline). */
export const ARTWORK_MIME_TYPES = [...IMAGE_MIME_TYPES, 'image/svg+xml', 'application/pdf'] as const;
export type ArtworkMime = (typeof ARTWORK_MIME_TYPES)[number];

export function sniffMime(bytes: Uint8Array): ArtworkMime | null {
  if (bytes.length < 12) return null;
  const b = bytes;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a) return 'image/png';
  const ascii = (from: number, to: number) => String.fromCharCode(...b.slice(from, to));
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return 'image/webp';
  if (ascii(4, 8) === 'ftyp' && ['avif', 'avis'].includes(ascii(8, 12))) return 'image/avif';
  if (ascii(0, 4) === '%PDF') return 'application/pdf';
  const head = new TextDecoder().decode(b.slice(0, Math.min(b.length, 512))).trimStart().toLowerCase();
  if (head.startsWith('<svg') || (head.startsWith('<?xml') && head.includes('<svg'))) return 'image/svg+xml';
  return null;
}

export type UploadValidation = { ok: true; mime: ArtworkMime } | { ok: false; error: string; status: number };

export function validateUpload(
  file: { declaredMime: string; size: number; bytes: Uint8Array },
  allowed: readonly string[] = IMAGE_MIME_TYPES,
  maxBytes: number = MAX_IMAGE_BYTES
): UploadValidation {
  if (file.size <= 0 || file.bytes.length === 0) return { ok: false, error: 'The file is empty', status: 400 };
  if (file.size > maxBytes) return { ok: false, error: `File too large. Max ${Math.round(maxBytes / 1024 / 1024)}MB`, status: 413 };
  if (!allowed.includes(file.declaredMime)) {
    return { ok: false, error: `Invalid file type. Allowed: ${allowed.map((m) => m.split('/')[1].replace('svg+xml', 'svg')).join(', ')}`, status: 415 };
  }
  const sniffed = sniffMime(file.bytes);
  if (!sniffed || !allowed.includes(sniffed)) {
    return { ok: false, error: 'File content does not match an allowed type', status: 415 };
  }
  if (sniffed !== file.declaredMime) {
    return { ok: false, error: 'File content does not match its declared type', status: 415 };
  }
  return { ok: true, mime: sniffed };
}

/** Parse a Supabase Storage public URL into bucket + object path (null for non-storage URLs). */
export function storageLocationFromUrl(url: string): { bucket: string; path: string } | null {
  try {
    const u = new URL(url);
    const m = u.pathname.match(/\/storage\/v1\/object\/(?:public|sign)\/([^/]+)\/(.+)$/);
    if (!m) return null;
    return { bucket: m[1], path: decodeURIComponent(m[2]) };
  } catch {
    return null;
  }
}
