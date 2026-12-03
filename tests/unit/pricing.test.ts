import { describe, it, expect } from 'vitest';
import {
  calculateEffectivePrice, computeTotals, evaluateCoupon, normalizeTiers, tierSavingsPercent,
  isValidOrderStatusTransition, DEFAULT_COMMERCE_RULES, type CouponRow,
} from '@/lib/pricing';

const tiers = [
  { minQty: 100, maxQty: 499, pricePerUnit: 74 },
  { minQty: 500, maxQty: 999, pricePerUnit: 68 },
  { minQty: 1000, pricePerUnit: 62 },
];

describe('bulk pricing tiers', () => {
  it('uses the base price below the first slab', () => expect(calculateEffectivePrice(85, 99, tiers)).toBe(85));
  it('applies slab boundaries inclusively', () => {
    expect(calculateEffectivePrice(85, 100, tiers)).toBe(74);
    expect(calculateEffectivePrice(85, 499, tiers)).toBe(74);
    expect(calculateEffectivePrice(85, 500, tiers)).toBe(68);
    expect(calculateEffectivePrice(85, 1000, tiers)).toBe(62);
    expect(calculateEffectivePrice(85, 50000, tiers)).toBe(62);
  });
  it('works with no tiers', () => expect(calculateEffectivePrice(85, 500, [])).toBe(85));
  it('normalizeTiers drops invalid rows and sorts', () => {
    const out = normalizeTiers([{ minQty: 500, pricePerUnit: 60 }, { minQty: 'x', pricePerUnit: 1 }, { minQty: 100, pricePerUnit: 70 }, null]);
    expect(out.map((t) => t.minQty)).toEqual([100, 500]);
  });
  it('normalizeTiers tolerates non-arrays', () => expect(normalizeTiers(undefined)).toEqual([]));
  it('computes savings percent', () => {
    expect(tierSavingsPercent(100, 80)).toBe(20);
    expect(tierSavingsPercent(100, 120)).toBe(0);
  });
});

const coupon = (over: Partial<CouponRow> = {}): CouponRow => ({
  code: 'T', type: 'percent', value: 10, min_order: 0, max_discount: null, used_count: 0, usage_limit: null, is_active: true, ...over,
});

describe('coupon evaluation', () => {
  it('percent discount', () => expect(evaluateCoupon(coupon(), 1000)).toEqual({ valid: true, discount: 100 }));
  it('percent discount honours max_discount cap', () => expect(evaluateCoupon(coupon({ max_discount: 50 }), 1000).discount).toBe(50));
  it('flat discount never exceeds subtotal', () => expect(evaluateCoupon(coupon({ type: 'flat', value: 500 }), 300).discount).toBe(300));
  it('rejects below minimum order', () => {
    const r = evaluateCoupon(coupon({ min_order: 2000 }), 1500);
    expect(r.valid).toBe(false);
    expect(r.error).toMatch(/Minimum order/);
  });
  it('rejects inactive, missing, expired, not-yet-valid and exhausted coupons', () => {
    expect(evaluateCoupon(coupon({ is_active: false }), 1000).valid).toBe(false);
    expect(evaluateCoupon(null, 1000).valid).toBe(false);
    expect(evaluateCoupon(coupon({ expires_at: '2000-01-01' }), 1000).error).toMatch(/expired/);
    expect(evaluateCoupon(coupon({ valid_from: '2999-01-01' }), 1000).valid).toBe(false);
    expect(evaluateCoupon(coupon({ usage_limit: 5, used_count: 5 }), 1000).error).toMatch(/limit/);
  });
});

describe('order totals', () => {
  it('computes GST on the discounted amount and adds shipping below the threshold', () => {
    const t = computeTotals([{ lineTotal: 1000, gstPercent: 12 }], 100);
    expect(t.subtotal).toBe(1000);
    expect(t.discount).toBe(100);
    expect(t.taxableAmount).toBe(900);
    expect(t.gstAmount).toBe(108);
    expect(t.shippingCharge).toBe(DEFAULT_COMMERCE_RULES.standardShippingCharge);
    expect(t.grandTotal).toBe(900 + 108 + 149);
  });
  it('gives free shipping at or above the threshold', () => {
    const t = computeTotals([{ lineTotal: 20000, gstPercent: 12 }], 0);
    expect(t.shippingCharge).toBe(0);
    expect(t.grandTotal).toBe(22400);
  });
  it('splits mixed GST rates proportionally', () => {
    const t = computeTotals([{ lineTotal: 1000, gstPercent: 12 }, { lineTotal: 1000, gstPercent: 5 }], 0);
    expect(t.gstAmount).toBe(170);
    expect(t.gstBreakdown).toHaveLength(2);
  });
  it('clamps discount to the subtotal and handles empty carts', () => {
    expect(computeTotals([{ lineTotal: 100, gstPercent: 12 }], 999).discount).toBe(100);
    expect(computeTotals([], 0).grandTotal).toBe(0);
  });
});

describe('order status workflow', () => {
  it('allows the forward path', () => {
    for (const [a, b] of [['pending', 'confirmed'], ['confirmed', 'processing'], ['processing', 'shipped'], ['shipped', 'delivered'], ['delivered', 'refunded']]) {
      expect(isValidOrderStatusTransition(a, b)).toBe(true);
    }
  });
  it('blocks skipping and going backwards', () => {
    expect(isValidOrderStatusTransition('pending', 'shipped')).toBe(false);
    expect(isValidOrderStatusTransition('delivered', 'processing')).toBe(false);
    expect(isValidOrderStatusTransition('shipped', 'cancelled')).toBe(false);
    expect(isValidOrderStatusTransition('refunded', 'pending')).toBe(false);
    expect(isValidOrderStatusTransition('bogus', 'pending')).toBe(false);
  });
});
