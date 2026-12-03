import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { isTrustedMutation } from '@/lib/security/request';

type Params = { params: Promise<{ itemId: string }> };

async function guard(request: NextRequest) {
  if (!isTrustedMutation(request)) return { error: NextResponse.json({ success: false, error: 'Invalid request origin' }, { status: 403 }) };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 }) };
  return { supabase, user };
}

export async function PUT(request: NextRequest, { params }: Params) {
  try {
    const g = await guard(request);
    if ('error' in g) return g.error;
    const { itemId } = await params;
    const body = await request.json().catch(() => ({}));
    const quantity = parseInt(body?.quantity, 10);
    if (!Number.isFinite(quantity) || quantity > 100000) {
      return NextResponse.json({ success: false, error: 'Invalid quantity' }, { status: 400 });
    }
    if (quantity <= 0) {
      await g.supabase.from('cart_items').delete().eq('id', itemId).eq('user_id', g.user.id);
      return NextResponse.json({ success: true, message: 'Item removed' });
    }
    const { data: updated, error } = await g.supabase
      .from('cart_items')
      .update({ quantity, updated_at: new Date().toISOString() })
      .eq('id', itemId)
      .eq('user_id', g.user.id)
      .select('*, products(*)')
      .maybeSingle();
    if (error || !updated) return NextResponse.json({ success: false, error: 'Failed to update item' }, { status: 400 });
    return NextResponse.json({ success: true, item: updated });
  } catch (err) {
    console.error('[Cart item PUT]', err);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: Params) {
  try {
    const g = await guard(request);
    if ('error' in g) return g.error;
    const { itemId } = await params;
    await g.supabase.from('cart_items').delete().eq('id', itemId).eq('user_id', g.user.id);
    return NextResponse.json({ success: true, message: 'Item deleted' });
  } catch (err) {
    console.error('[Cart item DELETE]', err);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
