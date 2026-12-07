import { describe, it, expect } from 'vitest';
import { AdminProductSchema } from '@/lib/api';
import { friendlyIssue, productConsistencyError } from '@/lib/admin-errors';
import { validateProduct } from '@/components/admin/ProductForm';

const good = { name: 'Kaju Box', slug: 'kaju-box', base_price: 40 };

describe('friendlyIssue', () => {
  it('names the field in plain words', () => {
    const r = AdminProductSchema.safeParse({ ...good, base_price: 'abc' });
    expect(!r.success && friendlyIssue(r.error.issues[0])).toMatch(/^Price per piece/);
    const s = AdminProductSchema.safeParse({ ...good, slug: 'Bad Slug!' });
    expect(!s.success && friendlyIssue(s.error.issues[0])).toMatch(/Slug/);
    const c = AdminProductSchema.safeParse({ ...good, category_id: 'not-a-uuid' });
    expect(!c.success && friendlyIssue(c.error.issues[0])).toMatch(/Category/);
  });
  it('handles a missing issue', () => expect(friendlyIssue(undefined)).toMatch(/check the form/i));
});

describe('productConsistencyError', () => {
  it('flags MRP below price and wholesale above price', () => {
    expect(productConsistencyError({ base_price: 50, mrp: 40 })).toMatch(/MRP/);
    expect(productConsistencyError({ base_price: 50, wholesale_price: 60 })).toMatch(/Wholesale/);
    expect(productConsistencyError({ base_price: 50, mrp: 60, wholesale_price: 45 })).toBeNull();
    expect(productConsistencyError({ mrp: 10 })).toBeNull();
  });
});

describe('validateProduct (form)', () => {
  const base: any = { name: 'Kaju Box', slug: 'kaju-box', base_price: '40', mrp: '', wholesale_price: '', min_order_qty: '50', stock: '10', low_stock_threshold: '5', gst_percent: '12' };
  it('accepts a complete product', () => expect(validateProduct(base)).toEqual({}));
  it('reports each bad field', () => {
    const e = validateProduct({ ...base, name: '', slug: 'Bad Slug', base_price: '', min_order_qty: '0', stock: '-1', gst_percent: '150' });
    expect(Object.keys(e).sort()).toEqual(['base_price', 'gst_percent', 'min_order_qty', 'name', 'slug', 'stock'].sort());
    expect(validateProduct({ ...base, mrp: '10' }).mrp).toMatch(/MRP/);
  });
});
