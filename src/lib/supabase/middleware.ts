/**
 * Supabase Middleware — Session Refresh
 * Keeps user session alive across navigations by updating the session cookie
 * This runs in the Next.js Edge runtime (src/middleware.ts)
 */
import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

export async function updateSession(request: NextRequest) {
  // Expose the path to server layouts (used by the admin layout's auth guard).
  request.headers.set('x-pathname', request.nextUrl.pathname);
  let supabaseResponse = NextResponse.next({ request });

  // Fail with a readable message (not an opaque 500 stack) when the deployment is missing its Supabase configuration.
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    console.error('[config] NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY are not set.');
    return new NextResponse('Service temporarily unavailable: the site is not fully configured yet.', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Retry-After': '300' },
    });
  }

  const supabase = createServerClient<any>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Refresh the user session — do NOT remove this line
  // It is required to keep the session alive & protect server routes
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Protect /account/* routes — redirect to login if not authenticated
  const { pathname } = request.nextUrl;

  if (pathname.startsWith('/account') && !user) {
    const loginUrl = new URL('/auth/login', request.url);
    loginUrl.searchParams.set('returnUrl', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Protect /admin/* pages — a signed admin cookie is required (verified fully in the admin layout and
  // in every /api/admin handler). Customer Supabase sessions never grant admin access.
  if (pathname.startsWith('/admin') && pathname !== '/admin/login' && !request.cookies.get('mb_admin_session')?.value) {
    const adminLoginUrl = new URL('/admin/login', request.url);
    adminLoginUrl.searchParams.set('returnUrl', pathname);
    return NextResponse.redirect(adminLoginUrl);
  }

  // Admin API: reject anything without an admin cookie before it reaches a handler (each handler still verifies the
  // signature, expiry, live role and revocation). Only the login endpoint is open.
  if (pathname.startsWith('/api/admin') && pathname !== '/api/admin/auth/login' && !request.cookies.get('mb_admin_session')?.value) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401, headers: { 'Cache-Control': 'no-store' } });
  }

  // Prevent logged-in users from hitting auth pages
  if (pathname === '/auth/login' && user) {
    const returnUrl = request.nextUrl.searchParams.get('returnUrl') || '/account';
    return NextResponse.redirect(new URL(returnUrl, request.url));
  }

  return supabaseResponse;
}
