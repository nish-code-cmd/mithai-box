import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { isTrustedMutation } from '@/lib/security/request';

async function signOutAndRedirect(request: NextRequest) {
  try {
    const supabase = await createClient();
    await supabase.auth.signOut();
  } catch {
    /* best effort */
  }
  return NextResponse.redirect(new URL('/auth/login?loggedOut=1', request.url), { status: 303 });
}

// GET is intentionally not a sign-out (prevents logout via <img src> / link prefetch).
export async function GET(request: NextRequest) {
  return NextResponse.redirect(new URL('/', request.url), { status: 303 });
}

export async function POST(request: NextRequest) {
  if (!isTrustedMutation(request)) {
    return NextResponse.json({ error: 'Cross-origin request blocked' }, { status: 403 });
  }
  return signOutAndRedirect(request);
}
