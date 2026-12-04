import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getAdminClient } from '@/lib/supabase/admin';
import { consumePersistentRateLimit } from '@/lib/security/rate-limit';
import { isTrustedMutation } from '@/lib/security/request';
import { AddressInput, MAX_SAVED_ADDRESSES } from '@/lib/validation/address';

export async function GET() {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const admin = getAdminClient();
    const { data: addresses, error } = await admin
      .from('addresses')
      .select('*')
      .eq('user_id', user.id)
      .order('is_default', { ascending: false });

    if (error) {
      return NextResponse.json({ success: false, error: 'Could not load addresses' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      data: (addresses || []).map((a) => ({
        id: a.id,
        fullName: a.name,
        phone: a.phone,
        addressLine1: a.line1,
        addressLine2: a.line2,
        city: a.city,
        state: a.state,
        pincode: a.pincode,
        isDefault: a.is_default,
      })),
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!isTrustedMutation(request)) return NextResponse.json({ success: false, error: 'Invalid request origin' }, { status: 403 });
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const rl = await consumePersistentRateLimit({ namespace: 'address-write', identifier: user.id, limit: 40, windowMs: 60 * 60 * 1000 });
    if (!rl.allowed) return NextResponse.json({ success: false, error: 'Too many changes. Please try again later.' }, { status: 429 });

    const parsed = AddressInput.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'Invalid address' }, { status: 400 });
    const b = parsed.data;

    const admin = getAdminClient();
    const { count } = await admin.from('addresses').select('id', { count: 'exact', head: true }).eq('user_id', user.id);
    if ((count ?? 0) >= MAX_SAVED_ADDRESSES) return NextResponse.json({ success: false, error: `You can save up to ${MAX_SAVED_ADDRESSES} addresses. Delete one first.` }, { status: 400 });

    if (b.isDefault) await admin.from('addresses').update({ is_default: false }).eq('user_id', user.id);
    const { data: created, error } = await admin
      .from('addresses')
      .insert({ user_id: user.id, name: b.name, phone: b.phone, line1: b.line1, line2: b.line2, city: b.city, state: b.state, pincode: b.pincode, is_default: b.isDefault })
      .select()
      .single();
    if (error) {
      console.error('[addresses POST]', error.message);
      return NextResponse.json({ success: false, error: 'Could not save the address' }, { status: 400 });
    }
    return NextResponse.json({ success: true, data: created }, { status: 201 });
  } catch (err) {
    console.error('[addresses POST]', err);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
