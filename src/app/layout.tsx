import type { Metadata } from 'next';
import './globals.css';
import { JsonLd } from '@/components/seo/JsonLd';
import { organizationJsonLd, SITE_URL } from '@/lib/seo';
import { BUSINESS } from '@/lib/constants';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${BUSINESS.brand} — Premium Mithai & Sweet Packaging`,
    template: `%s | ${BUSINESS.brand}`,
  },
  description:
    'Premium mithai boxes, dry-fruit boxes, chocolate boxes, cake boxes, wedding packaging, gift hampers, and customized corporate packaging. 40 years of manufacturing expertise by Ajay Packers, Mirzapur.',
  keywords: [
    'mithai boxes',
    'sweet packaging',
    'dry fruit boxes',
    'chocolate boxes',
    'wedding packaging',
    'gift hampers',
    'corporate gifting',
    'bulk packaging',
    'wholesale packaging',
    'Mirzapur packaging',
    'Ajay Packers',
    'Mithai Box Wala',
  ],
  authors: [{ name: BUSINESS.brand }],
  creator: BUSINESS.brand,
  publisher: BUSINESS.manufacturer,
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true },
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: SITE_URL,
    siteName: BUSINESS.brand,
    title: `${BUSINESS.brand} — Premium Mithai & Sweet Packaging`,
    description:
      'Premium mithai boxes and packaging solutions. 40 years of manufacturing experience. Wholesale and customized packaging available.',
    images: [
      {
        url: '/images/editorial/gift-boxes-table.jpg',
        alt: `${BUSINESS.brand} — Premium Packaging`,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${BUSINESS.brand} — Premium Mithai & Sweet Packaging`,
    description: 'Premium mithai boxes and packaging. 40 years manufacturing expertise.',
    images: ['/images/editorial/gift-boxes-table.jpg'],
  },
  verification: {},
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        {/* Google Fonts: Cormorant Garamond (display serif) */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500&family=Inter:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <JsonLd data={organizationJsonLd()} />
      </head>
      <body>{children}</body>
    </html>
  );
}
