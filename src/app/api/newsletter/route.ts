import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdminClient } from '@/lib/supabase/admin';
import { consumePersistentRateLimit } from '@/lib/security/rate-limit';
import { getClientIp, isTrustedMutation } from '@/lib/security/request';

const Schema = z.object({ email: z.string().trim().toLowerCase().email().max(254), website: z.string().optional() });

export async function POST(request: NextRequest) {
  try {
    if (!isTrustedMutation(request)) return NextResponse.json({ success: false, error: 'Invalid request origin' }, { status: 403 });
    const parsed = Schema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ success: false, error: 'Please provide a valid email address.' }, { status: 400 });
    if (parsed.data.website) return NextResponse.json({ success: true, message: 'Subscribed' }); // honeypot

    const rl = await consumePersistentRateLimit({ namespace: 'newsletter', identifier: getClientIp(request), limit: 6, windowMs: 60 * 60 * 1000 });
    if (!rl.allowed) return NextResponse.json({ success: false, error: 'Too many attempts. Please try again later.' }, { status: 429 });

    const { error } = await getAdminClient().from('newsletter_subscribers').upsert({ email: parsed.data.email }, { onConflict: 'email', ignoreDuplicates: true });
    if (error) {
      console.error('[Newsletter]', error.message);
      return NextResponse.json({ success: false, error: 'Could not subscribe right now.' }, { status: 500 });
    }
    return NextResponse.json({ success: true, message: 'Thank you for subscribing to Mithai Box Wala updates!' });
  } catch (err) {
    console.error('[Newsletter]', err);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
