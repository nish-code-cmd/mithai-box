import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';
import { getAdminClient } from '@/lib/supabase/admin';
import { consumePersistentRateLimit } from '@/lib/security/rate-limit';
import { isTrustedMutation } from '@/lib/security/request';

export async function GET() {
  try {
    const supabase = await createClient();
    const { data: { user }, error } = await supabase.auth.getUser();

    if (error || !user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const admin = getAdminClient();
    const { data: profile } = await admin
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle();

    return NextResponse.json({
      success: true,
      data: {
        id: user.id,
        email: user.email,
        name: profile?.name || null,
        phone: profile?.phone || null,
        company: profile?.company || null,
        gstin: profile?.gstin || null,
        role: profile?.role || 'customer',
        createdAt: profile?.created_at || user.created_at,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message || 'Internal server error' }, { status: 500 });
  }
}

const ProfileSchema = z.object({
  name: z.string().trim().min(1, 'Please enter your name').max(120),
  phone: z.preprocess((v) => (typeof v === 'string' && v.trim() === '' ? undefined : v), z.string().trim().regex(/^[0-9+()\-\s]{7,20}$/, 'Enter a valid phone number').optional()),
  company: z.preprocess((v) => (typeof v === 'string' && v.trim() === '' ? undefined : v), z.string().trim().max(160).optional()),
  gstin: z.preprocess((v) => (typeof v === 'string' && v.trim() === '' ? undefined : typeof v === 'string' ? v.trim().toUpperCase() : v), z.string().regex(/^[0-9]{2}[A-Z0-9]{10}[0-9A-Z]{3}$/, 'GSTIN must be 15 characters').optional()),
});

export async function PUT(request: NextRequest) {
  try {
    if (!isTrustedMutation(request)) return NextResponse.json({ success: false, error: 'Invalid request origin' }, { status: 403 });
    const supabase = await createClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const rl = await consumePersistentRateLimit({ namespace: 'profile-update', identifier: user.id, limit: 30, windowMs: 60 * 60 * 1000 });
    if (!rl.allowed) return NextResponse.json({ success: false, error: 'Too many updates. Please try again later.' }, { status: 429 });

    const parsed = ProfileSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'Invalid input' }, { status: 400 });
    const b = parsed.data;

    // Only these four columns can change — role / is_active can never be set from here.
    const { data: updated, error: updateErr } = await getAdminClient()
      .from('profiles')
      .update({ name: b.name, phone: b.phone ?? null, company: b.company ?? null, gstin: b.gstin ?? null, updated_at: new Date().toISOString() })
      .eq('id', user.id)
      .select('name, phone, company, gstin')
      .single();
    if (updateErr) {
      console.error('[profile update]', updateErr.message);
      return NextResponse.json({ success: false, error: 'Could not save your profile' }, { status: 400 });
    }
    return NextResponse.json({ success: true, data: updated });
  } catch (err) {
    console.error('[profile update]', err);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
