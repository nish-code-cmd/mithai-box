import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdminClient } from '@/lib/supabase/admin';
import { sendEmail } from '@/lib/email';
import { consumePersistentRateLimit } from '@/lib/security/rate-limit';
import { getClientIp, isTrustedMutation } from '@/lib/security/request';

const Schema = z.object({ email: z.string().trim().toLowerCase().email('Please enter a valid email address').max(254) });
const isProd = process.env.NODE_ENV === 'production';

function emailConfigured() {
  if (process.env.MOCK_EMAIL === 'true') return true;
  const provider = process.env.EMAIL_PROVIDER ?? 'resend';
  return provider === 'smtp' ? !!process.env.SMTP_HOST : !!process.env.RESEND_API_KEY;
}

/**
 * Password reset that does not depend on Supabase's built-in mailer (which on the free tier only emails your own
 * team members and is heavily rate-limited). We generate the recovery token server-side and send the link ourselves.
 * The response is identical whether or not the account exists (no account enumeration).
 * In local development with no email provider configured, the link is returned so the flow can still be tested.
 */
export async function POST(request: NextRequest) {
  try {
    if (!isTrustedMutation(request)) return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
    const parsed = Schema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid email' }, { status: 400 });
    const { email } = parsed.data;

    const rl = await consumePersistentRateLimit({ namespace: 'forgot-password', identifier: `${getClientIp(request)}:${email}`, limit: 5, windowMs: 60 * 60 * 1000 });
    if (!rl.allowed) return NextResponse.json({ error: 'Too many reset requests. Please try again in a while.' }, { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } });

    const generic = { success: true, message: 'If an account exists for that email, a reset link has been sent.' };
    const { data, error } = await getAdminClient().auth.admin.generateLink({ type: 'recovery', email });
    const tokenHash = data?.properties?.hashed_token;
    if (error || !tokenHash) {
      if (error && !/not found|no user/i.test(error.message)) console.error('[forgot-password] generateLink failed:', error.message);
      return NextResponse.json(generic);
    }

    const base = isProd && process.env.NEXT_PUBLIC_APP_URL ? process.env.NEXT_PUBLIC_APP_URL.replace(/\/$/, '') : request.nextUrl.origin;
    const link = `${base}/auth/confirm?token_hash=${encodeURIComponent(tokenHash)}&type=recovery&next=/auth/reset-password`;

    if (!emailConfigured()) {
      console.warn(`[forgot-password] No email provider configured (set RESEND_API_KEY or SMTP_*). Reset link for ${email}: ${link}`);
      return NextResponse.json(isProd ? generic : { ...generic, devLink: link, devNote: 'Email is not configured, so the link is shown here (local development only).' });
    }

    const html = `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#24211F">
      <h2 style="color:#681B2D">Reset your password</h2>
      <p>We received a request to reset the password for your Mithai Box Wala account. This link works once and expires in 1 hour.</p>
      <p style="margin:28px 0"><a href="${link}" style="background:#681B2D;color:#fff;padding:13px 24px;border-radius:8px;text-decoration:none;font-weight:600">Choose a new password</a></p>
      <p style="font-size:13px;color:#6B6663">If the button does not work, paste this into your browser:<br/><span style="word-break:break-all">${link}</span></p>
      <p style="font-size:13px;color:#6B6663">If you did not ask for this, you can safely ignore this email.</p></div>`;
    try {
      await sendEmail({ to: email, subject: 'Reset your Mithai Box Wala password', html, text: `Reset your password: ${link}\nThis link works once and expires in 1 hour.` });
    } catch (e) {
      console.error('[forgot-password] email send failed:', e instanceof Error ? e.message : e);
      if (!isProd) return NextResponse.json({ ...generic, devLink: link, devNote: `Email sending failed (${e instanceof Error ? e.message : 'unknown'}); link shown here (local development only).` });
    }
    return NextResponse.json(generic);
  } catch (err) {
    console.error('[forgot-password] unexpected', err);
    return NextResponse.json({ error: 'Could not process the request. Please try again.' }, { status: 500 });
  }
}
