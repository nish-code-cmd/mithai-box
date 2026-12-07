import type { ZodIssue } from 'zod';

const LABELS: Record<string, string> = {
  name: 'Name', slug: 'Slug', sku: 'SKU', description: 'Description', category_id: 'Category', base_price: 'Price per piece', mrp: 'MRP',
  wholesale_price: 'Wholesale price', min_order_qty: 'Minimum order quantity', unit: 'Unit', stock: 'Stock', low_stock_threshold: 'Low-stock alert',
  gst_percent: 'GST %', hsn_code: 'HSN code', weight_grams: 'Weight', compartments: 'Compartments', board_gsm: 'Board GSM', images: 'Images',
  bulk_pricing_tiers: 'Bulk pricing slab', dimensions: 'Dimensions', tags: 'Tags', materials: 'Materials', colors: 'Colours', finishes: 'Finishes',
};

/** Turns a validation issue into a sentence an owner can act on ("Price per piece must be a number"). */
export function friendlyIssue(issue: Pick<ZodIssue, 'path' | 'message' | 'code'> | undefined): string {
  if (!issue) return 'Please check the form and try again.';
  const key = String(issue.path[0] ?? '');
  const label = LABELS[key] ?? (key ? key.replace(/_/g, ' ') : 'This field');
  const msg = issue.message;
  if (/^Invalid input: expected \w+, received (undefined|null)/i.test(msg) || issue.code === 'invalid_type') return `${label} is required or has the wrong type`;
  if (/too small|at least|>=|must contain at least/i.test(msg) && key === 'name') return 'Name must be at least 2 characters';
  if (/uuid/i.test(msg)) return `${label} is not valid. Pick one from the list`;
  if (/too small|greater than|>=\s*\d/i.test(msg)) return `${label} is too small`;
  if (/too big|less than|<=\s*\d|at most/i.test(msg)) return `${label} is too large`;
  if (key === 'slug') return 'Slug may only contain lowercase letters, numbers and hyphens';
  return `${label}: ${msg}`;
}

/** Cross-field rules the schema cannot express. Returns a message, or null when the product is consistent. */
export function productConsistencyError(p: { base_price?: number | null; mrp?: number | null; wholesale_price?: number | null }): string | null {
  const base = p.base_price ?? undefined;
  if (p.mrp != null && base != null && p.mrp < base) return 'MRP cannot be lower than the price per piece';
  if (p.wholesale_price != null && base != null && p.wholesale_price > base) return 'Wholesale price cannot be higher than the normal price per piece';
  return null;
}
