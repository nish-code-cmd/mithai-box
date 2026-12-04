import { sendSafely, sendWelcomeEmail } from '@/lib/email';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdminClient } from '@/lib/supabase/admin';
import { consumePersistentRateLimit } from '@/lib/security/rate-limit';
import { checkPassword } from '@/lib/security/password';
import { getClientIp, isTrustedMutation } from '@/lib/security/request';

/** Local development only: expose the real cause so setup problems are diagnosable. Never in production. */
const devDetail = (m?: string) => (process.env.NODE_ENV !== 'production' && m ? { detail: m } : {});

const RegisterSchema = z.object({
  name: z.string().trim().min(2, 'Full name is required').max(100),
  email: z.string().trim().toLowerCase().email('Please enter a valid email address').max(254),
  phone: z.preprocess((v) => (typeof v === 'string' && v.trim() === '' ? undefined : v), z.string().trim().regex(/^[+\d][\d\s-]{6,17}$/, 'Enter a valid phone number').optional()),
  password: z.string().max(72, 'Password is too long'),
});

export async function POST(request: NextRequest) {
  try {
    if (!isTrustedMutation(request)) return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
    const rl = await consumePersistentRateLimit({ namespace: 'register', identifier: getClientIp(request), limit: 8, windowMs: 60 * 60 * 1000 });
    if (!rl.allowed) return NextResponse.json({ error: 'Too many sign-up attempts. Please try again later.' }, { status: 429 });

    const parsed = RegisterSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid input' }, { status: 400 });
    const { name, email, phone, password } = parsed.data;
    const weak = checkPassword(password, 'customer', { email, name });
    if (weak) return NextResponse.json({ error: weak }, { status: 400 });

    const admin = getAdminClient();
    const { data: authData, error: authError } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: name, name, phone: phone ?? null },
    });
    if (authError || !authData?.user) {
      const msg = (authError?.message ?? '').toLowerCase();
      if (msg.includes('already') || msg.includes('exists') || msg.includes('registered')) {
        return NextResponse.json({ error: 'An account with this email already exists. Please sign in.' }, { status: 409 });
      }
      console.error('[Register] auth error', authError?.message);
      return NextResponse.json({ error: 'Could not create your account. Please try again.', ...devDetail(authError?.message) }, { status: 400 });
    }
    const user = authData.user;

    // Sync public.profiles. Never allow this endpoint to produce anything but a customer.
    const { error: profileError } = await admin.from('profiles').upsert(
      { id: user.id, email, name, phone: phone ?? null, role: 'customer', is_active: true, updated_at: new Date().toISOString() },
      { onConflict: 'id' }
    );
    if (profileError) {
      console.error('[Register] profile sync failed, rolling back auth user', profileError.message);
      await admin.auth.admin.deleteUser(user.id);
      return NextResponse.json({ error: 'Could not finish creating your account. Please try again.', ...devDetail(`${profileError.message} — run the SQL migrations (see pnpm run diagnose)`) }, { status: 500 });
    }

    await sendSafely('welcome', () => sendWelcomeEmail(email, name));
    return NextResponse.json({ success: true, message: 'Account created successfully', user: { id: user.id, email, name } });
  } catch (err) {
    console.error('[Register] unexpected', err);
    return NextResponse.json({ error: 'Registration failed. Please try again.', ...devDetail(err instanceof Error ? `${err.message} — run pnpm run diagnose` : undefined) }, { status: 500 });
  }
}
