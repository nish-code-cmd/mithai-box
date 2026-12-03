import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { isTrustedMutation } from '@/lib/security/request';

const IdSchema = z.string().uuid();

async function authed() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return { supabase, user };
}

export async function GET() {
  try {
    const { supabase, user } = await authed();
    if (!user) return NextResponse.json({ success: true, data: [] });
    const { data, error } = await supabase
      .from('wishlists')
      .select('product_id, created_at, products(id, name, slug, base_price, mrp, images, stock, is_active)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    if (error) return NextResponse.json({ success: false, error: 'Failed to load wishlist' }, { status: 500 });
    return NextResponse.json({ success: true, data: (data ?? []).map((r: any) => r.products).filter((p: any) => p?.is_active) });
  } catch (err) {
    console.error('[Wishlist GET]', err);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}

/** Guests get a 401 so the UI can prompt for sign-in; the heart toggle is kept optimistic client-side. */
export async function POST(request: NextRequest) {
  try {
    if (!isTrustedMutation(request)) return NextResponse.json({ success: false, error: 'Invalid request origin' }, { status: 403 });
    const { supabase, user } = await authed();
    if (!user) return NextResponse.json({ success: false, error: 'Please sign in to save favourites' }, { status: 401 });
    const body = await request.json().catch(() => null);
    const id = IdSchema.safeParse(body?.productId);
    if (!id.success) return NextResponse.json({ success: false, error: 'Invalid product' }, { status: 400 });
    const { error } = await supabase.from('wishlists').upsert({ user_id: user.id, product_id: id.data }, { onConflict: 'user_id,product_id', ignoreDuplicates: true });
    if (error) return NextResponse.json({ success: false, error: 'Could not save to wishlist' }, { status: 400 });
    return NextResponse.json({ success: true, message: 'Added to wishlist', productId: id.data });
  } catch (err) {
    console.error('[Wishlist POST]', err);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    if (!isTrustedMutation(request)) return NextResponse.json({ success: false, error: 'Invalid request origin' }, { status: 403 });
    const { supabase, user } = await authed();
    if (!user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    const id = IdSchema.safeParse(new URL(request.url).searchParams.get('productId'));
    if (!id.success) return NextResponse.json({ success: false, error: 'Invalid product' }, { status: 400 });
    await supabase.from('wishlists').delete().eq('user_id', user.id).eq('product_id', id.data);
    return NextResponse.json({ success: true, message: 'Removed from wishlist', productId: id.data });
  } catch (err) {
    console.error('[Wishlist DELETE]', err);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
