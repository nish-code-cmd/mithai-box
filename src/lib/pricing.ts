/**
 * Pure pricing helpers (no I/O). Used by the cart, checkout, and admin routes,
 * and unit-tested directly. All money is in INR rupees.
 */

export interface BulkTier {
  minQty: number;
  maxQty?: number;
  pricePerUnit: number;
}

export interface PricedLine {
  productId: string;
  name: string;
  sku: string | null;
  image: string | null;
  quantity: number;
  basePrice: number;
  unitPrice: number;
  lineTotal: number;
  gstPercent: number;
  moq: number;
}

export interface CouponRow {
  code: string;
  type: 'percent' | 'flat';
  value: number;
  min_order: number | null;
  max_discount: number | null;
  used_count: number;
  usage_limit?: number | null;
  is_active: boolean;
  valid_from?: string | null;
  expires_at?: string | null;
}

export interface CouponResult {
  valid: boolean;
  discount: number;
  error?: string;
}

export interface CommerceRules {
  freeShippingThreshold: number;
  standardShippingCharge: number;
  defaultGstPercent: number;
}

export const DEFAULT_COMMERCE_RULES: CommerceRules = {
  freeShippingThreshold: 15000,
  standardShippingCharge: 149,
  defaultGstPercent: 12,
};

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Validate and normalise bulk tiers coming from JSONB / admin forms. Invalid rows are dropped. */
export function normalizeTiers(input: unknown): BulkTier[] {
  if (!Array.isArray(input)) return [];
  const tiers: BulkTier[] = [];
  for (const raw of input) {
    if (!raw || typeof raw !== 'object') continue;
    const r = raw as Record<string, unknown>;
    const minQty = Number(r.minQty ?? r.min_qty);
    const price = Number(r.pricePerUnit ?? r.price_per_unit ?? r.price);
    const maxRaw = r.maxQty ?? r.max_qty;
    const maxQty = maxRaw === undefined || maxRaw === null || maxRaw === '' ? undefined : Number(maxRaw);
    if (!Number.isFinite(minQty) || minQty < 1 || !Number.isFinite(price) || price < 0) continue;
    if (maxQty !== undefined && (!Number.isFinite(maxQty) || maxQty < minQty)) continue;
    tiers.push({ minQty: Math.floor(minQty), ...(maxQty !== undefined ? { maxQty: Math.floor(maxQty) } : {}), pricePerUnit: price });
  }
  return tiers.sort((a, b) => a.minQty - b.minQty);
}

/** Effective per-unit price for a quantity. Highest applicable tier wins; otherwise the base price. */
export function calculateEffectivePrice(basePrice: number, quantity: number, bulkTiers: BulkTier[] = []): number {
  if (!bulkTiers || bulkTiers.length === 0) return basePrice;
  const applicable = bulkTiers
    .filter((t) => quantity >= t.minQty && (t.maxQty === undefined || quantity <= t.maxQty))
    .sort((a, b) => b.minQty - a.minQty);
  return applicable.length > 0 ? applicable[0].pricePerUnit : basePrice;
}

/** Percentage saved vs. base price for a tier (0 if not cheaper). */
export function tierSavingsPercent(basePrice: number, tierPrice: number): number {
  if (basePrice <= 0 || tierPrice >= basePrice) return 0;
  return Math.round(((basePrice - tierPrice) / basePrice) * 100);
}

/** Validate a coupon against a subtotal and compute the discount. */
export function evaluateCoupon(coupon: CouponRow | null | undefined, subtotal: number, now: Date = new Date()): CouponResult {
  if (!coupon || !coupon.is_active) return { valid: false, discount: 0, error: 'Invalid or inactive coupon code' };
  if (coupon.valid_from && new Date(coupon.valid_from) > now) return { valid: false, discount: 0, error: 'Coupon is not yet active' };
  if (coupon.expires_at && new Date(coupon.expires_at) < now) return { valid: false, discount: 0, error: 'This coupon has expired' };
  const minOrder = Number(coupon.min_order ?? 0);
  if (minOrder > 0 && subtotal < minOrder) {
    return { valid: false, discount: 0, error: `Minimum order of ₹${minOrder.toLocaleString('en-IN')} required for this coupon` };
  }
  if (coupon.usage_limit && coupon.used_count >= coupon.usage_limit) {
    return { valid: false, discount: 0, error: 'Coupon usage limit reached' };
  }
  let discount = coupon.type === 'percent' ? (subtotal * Number(coupon.value)) / 100 : Number(coupon.value);
  if (coupon.type === 'percent' && coupon.max_discount) discount = Math.min(discount, Number(coupon.max_discount));
  discount = round2(Math.max(0, Math.min(discount, subtotal)));
  return { valid: true, discount };
}

export interface OrderTotals {
  subtotal: number;
  discount: number;
  taxableAmount: number;
  gstAmount: number;
  gstBreakdown: { percent: number; amount: number }[];
  shippingCharge: number;
  grandTotal: number;
}

/**
 * Totals for priced lines. GST is computed per line on its share of the discounted amount,
 * so mixed GST rates stay correct. Shipping is free at/above the threshold (post-discount).
 */
export function computeTotals(
  lines: Pick<PricedLine, 'lineTotal' | 'gstPercent'>[],
  discount: number,
  rules: CommerceRules = DEFAULT_COMMERCE_RULES
): OrderTotals {
  const subtotal = round2(lines.reduce((s, l) => s + l.lineTotal, 0));
  const safeDiscount = round2(Math.max(0, Math.min(discount, subtotal)));
  const taxableAmount = round2(subtotal - safeDiscount);
  const byRate = new Map<number, number>();
  for (const l of lines) {
    const share = subtotal > 0 ? (l.lineTotal / subtotal) * taxableAmount : 0;
    byRate.set(l.gstPercent, (byRate.get(l.gstPercent) ?? 0) + share * (l.gstPercent / 100));
  }
  const gstBreakdown = [...byRate.entries()].map(([percent, amount]) => ({ percent, amount: round2(amount) }));
  const gstAmount = round2(gstBreakdown.reduce((s, g) => s + g.amount, 0));
  const shippingCharge = subtotal === 0 || taxableAmount >= rules.freeShippingThreshold ? 0 : rules.standardShippingCharge;
  const grandTotal = round2(taxableAmount + gstAmount + shippingCharge);
  return { subtotal, discount: safeDiscount, taxableAmount, gstAmount, gstBreakdown, shippingCharge, grandTotal };
}

/** Order lifecycle (matches the CHECK constraint on orders.status). */
export const ORDER_STATUSES = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

const VALID_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: ['refunded'],
  cancelled: ['refunded'],
  refunded: [],
};

export function isValidOrderStatusTransition(from: string, to: string): boolean {
  return (VALID_TRANSITIONS[from as OrderStatus] ?? []).includes(to as OrderStatus);
}
