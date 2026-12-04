import { NextResponse } from 'next/server';

/**
 * Disabled on purpose. The site signs customers in with email + password. This legacy endpoint was open to anyone,
 * unthrottled, and could create accounts (and send email) without any checks, so it no longer does anything.
 */
export async function POST() {
  return NextResponse.json({ error: 'This sign-in method is not available.' }, { status: 410 });
}
