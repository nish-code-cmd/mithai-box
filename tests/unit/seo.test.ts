import { describe, it, expect } from 'vitest';
import { breadcrumbJsonLd, productJsonLd, organizationJsonLd, absoluteUrl } from '@/lib/seo';

describe('seo helpers', () => {
  it('builds absolute URLs', () => {
    expect(absoluteUrl('/products/x')).toMatch(/^https?:\/\/[^/]+\/products\/x$/);
    expect(absoluteUrl('https://cdn.example.com/a.webp')).toBe('https://cdn.example.com/a.webp');
  });
  it('marks stock status in the Product offer without inventing ratings', () => {
    const inStock = productJsonLd({ name: 'Box', slug: 'box', price: 85, stock: 10, images: ['/sample/box.webp'] }) as any;
    const out = productJsonLd({ name: 'Box', slug: 'box', price: 85, stock: 0 }) as any;
    expect(inStock.offers.availability).toContain('InStock');
    expect(out.offers.availability).toContain('OutOfStock');
    expect(inStock.offers.priceCurrency).toBe('INR');
    expect(inStock.aggregateRating).toBeUndefined();
    expect(inStock.review).toBeUndefined();
  });
  it('numbers breadcrumb positions from 1', () => {
    const b = breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Products', path: '/products' }]) as any;
    expect(b.itemListElement.map((i: any) => i.position)).toEqual([1, 2]);
  });
  it('organization data contains only stored facts (real phones, no invented rating)', () => {
    const json = JSON.stringify(organizationJsonLd());
    expect(json).not.toMatch(/aggregateRating|ratingValue/);
    expect(json).toContain('+919335744055');
    expect(json).toContain('Organization');
    expect(json).toContain('WebSite');
  });
});
