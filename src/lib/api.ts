import { NextResponse } from 'next/server';
import { z } from 'zod';

export const ok = <T>(data: T, init?: ResponseInit) => NextResponse.json({ success: true, data }, init);
export const fail = (error: string, status = 400) => NextResponse.json({ success: false, error }, { status });

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

/** Escape a value for CSV and neutralise spreadsheet formula injection. */
export function csvCell(value: unknown): string {
  let s = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

/** Escape user text for use inside a PostgREST `.or()` ilike filter. */
export function safeSearch(term: string): string {
  return term.replace(/[%,()*\\]/g, ' ').trim().slice(0, 80);
}

export function parsePaging(searchParams: URLSearchParams, defaultLimit = 20) {
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || String(defaultLimit), 10) || defaultLimit));
  return { page, limit, from: (page - 1) * limit, to: (page - 1) * limit + limit - 1 };
}

const emptyToNull = (v: unknown) => (v === '' || v === undefined ? null : v);
export const nullableNumber = z.preprocess(emptyToNull, z.coerce.number().nullable());
export const nullableString = z.preprocess(emptyToNull, z.string().trim().nullable());
export const stringList = z.preprocess(
  (v) => (typeof v === 'string' ? v.split(',').map((s) => s.trim()).filter(Boolean) : v),
  z.array(z.string().trim().min(1)).default([])
);

export const BulkTierInputSchema = z.object({
  minQty: z.coerce.number().int().min(1),
  maxQty: z.preprocess(emptyToNull, z.coerce.number().int().min(1).nullable()).optional(),
  pricePerUnit: z.coerce.number().min(0),
});

export const AdminProductSchema = z.object({
  name: z.string().trim().min(2).max(200),
  slug: z.string().trim().min(2).max(200).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug may only contain lowercase letters, numbers and hyphens'),
  description: nullableString.optional(),
  category_id: z.preprocess(emptyToNull, z.string().uuid().nullable()).optional(),
  base_price: z.coerce.number().min(0),
  mrp: nullableNumber.optional(),
  wholesale_price: nullableNumber.optional(),
  min_order_qty: z.coerce.number().int().min(1).default(1),
  unit: nullableString.optional(),
  sku: nullableString.optional(),
  images: z.array(z.string().min(1)).max(12).default([]),
  tags: stringList.optional(),
  is_active: z.boolean().default(true),
  is_featured: z.boolean().default(false),
  is_new_arrival: z.boolean().default(false),
  is_bestseller: z.boolean().default(false),
  is_customizable: z.boolean().default(true),
  is_food_grade: z.boolean().default(true),
  stock: z.coerce.number().int().min(0).default(0),
  low_stock_threshold: z.coerce.number().int().min(0).default(15),
  gst_percent: z.preprocess(emptyToNull, z.coerce.number().min(0).max(100).nullable()).optional(),
  hsn_code: nullableString.optional(),
  weight_grams: z.preprocess(emptyToNull, z.coerce.number().int().min(0).nullable()).optional(),
  bulk_pricing_tiers: z.array(BulkTierInputSchema).default([]),
  dimensions: z
    .object({
      length: z.coerce.number().min(0),
      width: z.coerce.number().min(0),
      height: z.coerce.number().min(0),
      unit: z.enum(['cm', 'mm', 'in']).default('cm'),
    })
    .nullable()
    .optional(),
  compartments: z.preprocess(emptyToNull, z.coerce.number().int().min(1).nullable()).optional(),
  materials: stringList.optional(),
  colors: stringList.optional(),
  finishes: stringList.optional(),
  board_gsm: z.preprocess(emptyToNull, z.coerce.number().int().min(0).nullable()).optional(),
});

export type AdminProductInput = z.infer<typeof AdminProductSchema>;
