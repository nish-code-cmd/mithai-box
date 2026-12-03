/**
 * Verifies an emailed one-time token (password recovery) and signs the user into a short reset session.
 * GET /auth/confirm?token_hash=...&type=recovery&next=/auth/reset-password
 */
import { NextRequest, NextResponse } from 'next/server';
import type { EmailOtpType } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const tokenHash = searchParams.get('token_hash');
  const type = searchParams.get('type') as EmailOtpType | null;
  const rawNext = searchParams.get('next') ?? '/auth/reset-password';
  const next = /^\/(?![/\\])[A-Za-z0-9/_\-?=&%.]*$/.test(rawNext) ? rawNext : '/auth/reset-password';

  if (tokenHash && type === 'recovery') {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) return NextResponse.redirect(`${origin}${next}`);
    console.error('[auth/confirm] verifyOtp failed:', error.message);
  }
  return NextResponse.redirect(`${origin}/forgot-password?error=link_expired`);
}
