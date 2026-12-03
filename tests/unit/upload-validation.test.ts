import { describe, it, expect } from 'vitest';
import { validateUpload, sniffMime, storageLocationFromUrl, ARTWORK_MIME_TYPES, MAX_IMAGE_BYTES } from '@/lib/storage/validation';
import { csvCell } from '@/lib/api';

const pad = (head: number[], len = 64) => Uint8Array.from([...head, ...new Array(Math.max(0, len - head.length)).fill(0)]);
const JPEG = pad([0xff, 0xd8, 0xff, 0xe0]);
const PNG = pad([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const WEBP = Uint8Array.from([...Buffer.from('RIFF'), 0, 0, 0, 0, ...Buffer.from('WEBP'), 0, 0, 0, 0]);
const PDF = Uint8Array.from([...Buffer.from('%PDF-1.7\n'), 0, 0, 0, 0]);

const file = (bytes: Uint8Array, declaredMime: string, size = bytes.length) => ({ bytes, declaredMime, size });

describe('image upload validation', () => {
  it('accepts jpeg / png / webp whose bytes match the declared type', () => {
    expect(validateUpload(file(JPEG, 'image/jpeg'))).toEqual({ ok: true, mime: 'image/jpeg' });
    expect(validateUpload(file(PNG, 'image/png')).ok).toBe(true);
    expect(validateUpload(file(WEBP, 'image/webp')).ok).toBe(true);
  });
  it('rejects a script renamed to .png with an image content-type', () => {
    const r = validateUpload(file(Uint8Array.from(Buffer.from('<script>alert(1)</script>........')), 'image/png'));
    expect(r.ok).toBe(false);
  });
  it('rejects a declared type that differs from the real content', () => {
    const r = validateUpload(file(PNG, 'image/jpeg'));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.status).toBe(415);
  });
  it('rejects unsupported types, empty files and oversize files (10MB)', () => {
    expect(validateUpload(file(PDF, 'application/pdf')).ok).toBe(false); // not allowed for product images
    expect(validateUpload(file(new Uint8Array(0), 'image/png')).ok).toBe(false);
    const big = validateUpload(file(JPEG, 'image/jpeg', MAX_IMAGE_BYTES + 1));
    expect(big.ok).toBe(false);
    if (!big.ok) expect(big.status).toBe(413);
  });
  it('allows PDF only where explicitly permitted (buyer artwork)', () => {
    expect(validateUpload(file(PDF, 'application/pdf'), ARTWORK_MIME_TYPES).ok).toBe(true);
  });
  it('sniffMime identifies formats from magic bytes', () => {
    expect(sniffMime(JPEG)).toBe('image/jpeg');
    expect(sniffMime(PDF)).toBe('application/pdf');
    expect(sniffMime(Uint8Array.from(Buffer.from('plain text file here')))).toBeNull();
  });
});

describe('storage URL parsing', () => {
  it('extracts bucket and path from public and signed URLs', () => {
    expect(storageLocationFromUrl('https://x.supabase.co/storage/v1/object/public/product-images/products/a%20b.webp')).toEqual({ bucket: 'product-images', path: 'products/a b.webp' });
    expect(storageLocationFromUrl('https://x.supabase.co/storage/v1/object/sign/custom-designs/enquiries/1.png?token=t')).toEqual({ bucket: 'custom-designs', path: 'enquiries/1.png' });
  });
  it('ignores non-storage URLs', () => {
    expect(storageLocationFromUrl('/images/products/a.png')).toBeNull();
    expect(storageLocationFromUrl('https://example.com/a.png')).toBeNull();
  });
});

describe('csv export safety', () => {
  it('neutralises spreadsheet formulas and escapes quotes', () => {
    expect(csvCell('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`);
    expect(csvCell('+1')).toBe(`"'+1"`);
    expect(csvCell('Ajay "Packers"')).toBe('"Ajay ""Packers"""');
    expect(csvCell(null)).toBe('""');
  });
});
