/**
 * Server-side cart & pricing service (Supabase PostgreSQL).
 * Prices ALWAYS come from the database — never from the client.
 */
import { getAdminClient } from '@/lib/supabase/admin';
import {
  calculateEffectivePrice,
  computeTotals,
  evaluateCoupon,
  normalizeTiers,
  DEFAULT_COMMERCE_RULES,
  type CommerceRules,
  type CouponResult,
  type CouponRow,
  type OrderTotals,
  type PricedLine,
} from '@/lib/pricing';

export { calculateEffectivePrice } from '@/lib/pricing';

export interface RequestedItem {
  productId: string;
  quantity: number;
}

export interface CartCalculation extends OrderTotals {
  items: (PricedLine & { slug: string; stock: number; stockAvailable: boolean })[];
  couponCode?: string;
  couponError?: string;
  isValid: boolean;
  errors: string[];
}

export async function getCommerceRules(): Promise<CommerceRules> {
  try {
    const { data } = await getAdminClient().from('settings').select('value').eq('key', 'commerce_rules').maybeSingle();
    const v = (data?.value ?? {}) as Record<string, unknown>;
    return {
      freeShippingThreshold: Number(v.free_shipping_threshold ?? DEFAULT_COMMERCE_RULES.freeShippingThreshold),
      standardShippingCharge: Number(v.standard_shipping_charge ?? DEFAULT_COMMERCE_RULES.standardShippingCharge),
      defaultGstPercent: Number(v.gst_percent ?? DEFAULT_COMMERCE_RULES.defaultGstPercent),
    };
  } catch {
    return DEFAULT_COMMERCE_RULES;
  }
}

/** Look up a coupon by code and evaluate it against a subtotal. */
export async function validateAndCalculateCoupon(code: string, subtotal: number): Promise<CouponResult & { coupon?: CouponRow }> {
  const normalized = code.trim().toUpperCase();
  const { data } = await getAdminClient().from('coupons').select('*').eq('code', normalized).maybeSingle();
  const coupon = (data as CouponRow | null) ?? null;
  const result = evaluateCoupon(coupon, subtotal);
  return coupon ? { ...result, coupon } : result;
}

/**
 * Price a list of requested items from the database: validates active, MOQ and stock,
 * applies bulk tiers, optional coupon, GST and shipping.
 */
export async function calculateCart(items: RequestedItem[], couponCode?: string | null): Promise<CartCalculation> {
  const errors: string[] = [];
  const merged = new Map<string, number>();
  for (const it of items) {
    const qty = Math.floor(Number(it.quantity));
    if (!it.productId || !Number.isFinite(qty) || qty < 1) continue;
    merged.set(it.productId, (merged.get(it.productId) ?? 0) + qty);
  }

  const rules = await getCommerceRules();
  const ids = [...merged.keys()];
  const lines: CartCalculation['items'] = [];

  if (ids.length > 0) {
    const { data: products } = await getAdminClient()
      .from('products')
      .select('id, name, slug, sku, base_price, bulk_pricing_tiers, min_order_qty, stock, images, gst_percent, is_active')
      .in('id', ids);

    const byId = new Map((products ?? []).map((p) => [p.id as string, p]));
    for (const [productId, quantity] of merged) {
      const p = byId.get(productId);
      if (!p || !p.is_active) {
        errors.push('A product in your cart is no longer available');
        continue;
      }
      const moq = Number(p.min_order_qty ?? 1);
      if (quantity < moq) {
        errors.push(`Minimum order quantity for "${p.name}" is ${moq}`);
        continue;
      }
      const stock = Number(p.stock ?? 0);
      const stockAvailable = stock >= quantity;
      if (!stockAvailable) errors.push(`"${p.name}" has insufficient stock (available: ${stock})`);

      const basePrice = Number(p.base_price);
      const unitPrice = calculateEffectivePrice(basePrice, quantity, normalizeTiers(p.bulk_pricing_tiers));
      lines.push({
        productId,
        name: p.name,
        slug: p.slug,
        sku: p.sku ?? null,
        image: Array.isArray(p.images) && p.images.length > 0 ? String(p.images[0]) : null,
        quantity,
        basePrice,
        unitPrice,
        lineTotal: Math.round(unitPrice * quantity * 100) / 100,
        gstPercent: Number(p.gst_percent ?? rules.defaultGstPercent),
        moq,
        stock,
        stockAvailable,
      });
    }
  }

  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
  let discount = 0;
  let appliedCode: string | undefined;
  let couponError: string | undefined;
  if (couponCode) {
    const res = await validateAndCalculateCoupon(couponCode, subtotal);
    if (res.valid) {
      discount = res.discount;
      appliedCode = couponCode.trim().toUpperCase();
    } else {
      couponError = res.error;
    }
  }

  const totals = computeTotals(lines, discount, rules);
  return {
    ...totals,
    items: lines,
    couponCode: appliedCode,
    couponError,
    errors,
    isValid: errors.length === 0 && lines.length > 0,
  };
}
