import { BUSINESS } from '@/lib/constants';

export const SITE_URL = (process.env.NEXT_PUBLIC_APP_URL || 'https://mithaiboxwala.com').replace(/\/$/, '');

export function absoluteUrl(path: string): string {
  if (/^https?:\/\//.test(path)) return path;
  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

/** Organization + WebSite + LocalBusiness built only from facts stored in constants (no invented ratings/phones). */
export function organizationJsonLd() {
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      '@id': `${SITE_URL}/#organization`,
      name: BUSINESS.brand,
      legalName: BUSINESS.manufacturer,
      url: SITE_URL,
      email: BUSINESS.email,
      logo: absoluteUrl('/images/brand/logo-badge.webp'),
      telephone: BUSINESS.phones[0].tel,
      taxID: BUSINESS.gstin,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'LocalBusiness',
      '@id': `${SITE_URL}/#localbusiness`,
      name: `${BUSINESS.brand} by ${BUSINESS.manufacturer}`,
      url: SITE_URL,
      email: BUSINESS.email,
      telephone: BUSINESS.phones.map((p) => p.tel),
      address: {
        '@type': 'PostalAddress',
        addressLocality: BUSINESS.address.city,
        addressRegion: BUSINESS.address.state,
        postalCode: BUSINESS.address.pincode,
        addressCountry: 'IN',
      },
      openingHours: 'Mo-Sa 10:00-18:00',
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      url: SITE_URL,
      name: BUSINESS.brand,
      potentialAction: {
        '@type': 'SearchAction',
        target: { '@type': 'EntryPoint', urlTemplate: `${SITE_URL}/products?search={search_term_string}` },
        'query-input': 'required name=search_term_string',
      },
    },
  ];
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: absoluteUrl(it.path) })),
  };
}

export function productJsonLd(p: {
  name: string; slug: string; description?: string | null; sku?: string | null; images?: string[]; price: number; stock: number; category?: string | null;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.name,
    description: p.description || undefined,
    sku: p.sku || undefined,
    category: p.category || undefined,
    image: (p.images ?? []).map(absoluteUrl),
    brand: { '@type': 'Brand', name: BUSINESS.brand },
    offers: {
      '@type': 'Offer',
      url: absoluteUrl(`/products/${p.slug}`),
      priceCurrency: 'INR',
      price: p.price,
      availability: p.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      seller: { '@type': 'Organization', name: BUSINESS.manufacturer },
    },
  };
}
