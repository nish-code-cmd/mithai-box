import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * Lightweight liveness check used by uptime monitors and the post-deploy smoke test.
 * It never touches the database, so it stays green even if Supabase is paused. It also reports
 * which required settings are present (names only, never values).
 */
export async function GET() {
  const required = ['NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'SUPABASE_SECRET_KEY', 'ADMIN_SESSION_SECRET', 'NEXT_PUBLIC_APP_URL'];
  const missing = required.filter((k) => !process.env[k]);
  return NextResponse.json(
    { status: missing.length === 0 ? 'ok' : 'degraded', missingConfig: missing, time: new Date().toISOString() },
    { status: 200, headers: { 'Cache-Control': 'no-store' } }
  );
}
