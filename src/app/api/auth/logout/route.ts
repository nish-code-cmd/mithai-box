/**
 * Auth API — Logout
 * POST /api/auth/logout
 *  - fetch()/XHR callers get JSON.
 *  - A plain HTML form post (the "Log Out" button on the account page) is redirected to the sign-in page, so the
 *    browser never lands on a blank page showing raw JSON.
 * Signing out also ends any admin session in this browser, so a shared computer is left fully signed out.
 */
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { clearAdminSessionCookie } from '@/lib/auth/session';
import { isTrustedMutation } from '@/lib/security/request';

export async function POST(request: NextRequest) {
  if (!isTrustedMutation(request)) return NextResponse.json({ error: 'Cross-origin request blocked' }, { status: 403 });

  try {
    await (await createClient()).auth.signOut();
  } catch (err) {
    console.error('[Logout] Error:', err);
  }
  await clearAdminSessionCookie().catch(() => {});

  const wantsHtml = (request.headers.get('accept') ?? '').includes('text/html');
  const res = wantsHtml
    ? NextResponse.redirect(new URL('/auth/login?loggedOut=1', request.url), { status: 303 })
    : NextResponse.json({ success: true }, { status: 200 });
  res.headers.set('Cache-Control', 'no-store');
  // Ask the browser to drop cached pages, storage and cookies for this site.
  res.headers.set('Clear-Site-Data', '"cache"');
  return res;
}
