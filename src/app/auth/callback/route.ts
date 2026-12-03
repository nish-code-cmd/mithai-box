/**
 * Auth Callback — Supabase redirects here after email link confirmation
 * GET /auth/callback?code=...
 */
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  // Only same-site relative paths: blocks open redirects such as //evil.com, /\\evil.com or @evil.com.
  const rawNext = searchParams.get('next') ?? '/account';
  const next = /^\/(?![/\\])[A-Za-z0-9/_\-?=&%.]*$/.test(rawNext) ? rawNext : '/account';

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      const forwardedHost = request.headers.get('x-forwarded-host');
      const isLocalEnv = process.env.NODE_ENV === 'development';

      if (isLocalEnv) {
        return NextResponse.redirect(`${origin}${next}`);
      } else if (forwardedHost) {
        return NextResponse.redirect(`https://${forwardedHost}${next}`);
      } else {
        return NextResponse.redirect(`${origin}${next}`);
      }
    }
  }

  // Return to error page if code missing or exchange failed
  return NextResponse.redirect(`${origin}/auth/login?error=auth_callback_failed`);
}
