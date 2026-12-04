import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getAdminClient } from '@/lib/supabase/admin';
import { isTrustedMutation } from '@/lib/security/request';
import { AddressInput } from '@/lib/validation/address';

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    if (!isTrustedMutation(request)) return NextResponse.json({ success: false, error: 'Invalid request origin' }, { status: 403 });
    const { id } = await params;
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const parsed = AddressInput.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'Invalid address' }, { status: 400 });
    const b = parsed.data;

    const admin = getAdminClient();
    if (b.isDefault) await admin.from('addresses').update({ is_default: false }).eq('user_id', user.id);
    const { data: updated, error } = await admin
      .from('addresses')
      .update({ name: b.name, phone: b.phone, line1: b.line1, line2: b.line2, city: b.city, state: b.state, pincode: b.pincode, is_default: b.isDefault })
      .eq('id', id)
      .eq('user_id', user.id)
      .select()
      .single();
    if (error || !updated) return NextResponse.json({ success: false, error: 'Address not found or update failed' }, { status: 400 });
    return NextResponse.json({ success: true, data: updated });
  } catch (err) {
    console.error('[addresses PUT]', err);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    if (!isTrustedMutation(request)) return NextResponse.json({ success: false, error: 'Invalid request origin' }, { status: 403 });
    const { id } = await params;
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const admin = getAdminClient();
    const { error } = await admin
      .from('addresses')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id);

    if (error) {
      return NextResponse.json({ success: false, error: 'Failed to delete address' }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
