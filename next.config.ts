import type { NextConfig } from 'next';

const isProd = process.env.NODE_ENV === 'production';
// HTTPS-only protections apply only when the site is really served over https (Vercel, or an https APP_URL).
const isHttps = isProd && (!!process.env.VERCEL || (process.env.NEXT_PUBLIC_APP_URL ?? '').startsWith('https://'));

// NOTE: `upgrade-insecure-requests` and HSTS must stay production-only. On http://localhost they make the browser
// re-request every script over https, which fails, so the page never hydrates (dead buttons, tabs and forms).
const contentSecurityPolicy = [
  "default-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  `script-src 'self' 'unsafe-inline'${isProd ? '' : " 'unsafe-eval'"} https://checkout.razorpay.com`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob: https:",
  `connect-src 'self' https://*.supabase.co wss://*.supabase.co https://*.ingest.sentry.io https://api.razorpay.com https://checkout.razorpay.com${isProd ? '' : ' ws://localhost:* http://localhost:*'}`,
  "frame-src 'self' https://api.razorpay.com https://checkout.razorpay.com https://www.google.com",
  ...(isHttps ? ['upgrade-insecure-requests'] : []),
].join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: contentSecurityPolicy },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  { key: 'Cross-Origin-Resource-Policy', value: 'same-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(self)' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  ...(isHttps ? [{ key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains; preload' }] : []),
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  experimental: {
    agentUpgrade: 'security',
  },
  images: {
    remotePatterns: [{ protocol: 'https', hostname: '**' }],
    dangerouslyAllowSVG: false,
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: securityHeaders,
      },
      // Private areas must never be stored by browsers, proxies or the back/forward cache.
      ...['/admin/:path*', '/account/:path*', '/auth/:path*', '/checkout/:path*', '/api/:path*'].map((source) => ({
        source,
        headers: [
          { key: 'Cache-Control', value: 'no-store, max-age=0' },
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
        ],
      })),
    ];
  },
};

export default nextConfig;
