/**
 * Cart API (signed-in customers; guests keep their cart in localStorage)
 * GET    /api/cart            — saved cart
 * POST   /api/cart            — add / set an item {product_id, quantity}
 * PATCH  /api/cart            — update quantity {item_id, quantity}
 * DELETE /api/cart?item_id=x  — remove an item
 */
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { isTrustedMutation } from '@/lib/security/request';

const AddSchema = z.object({ product_id: z.string().uuid(), quantity: z.coerce.number().int().min(1).max(100000).default(1) });
const PatchSchema = z.object({ item_id: z.string().uuid(), quantity: z.coerce.number().int().max(100000) });

async function authed() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return { supabase, user };
}
const unauthorized = () => NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
const forbidden = () => NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });

export async function GET() {
  try {
    const { supabase, user } = await authed();
    if (!user) return unauthorized();
    const { data, error } = await supabase
      .from('cart_items')
      .select('*, products(id, name, slug, base_price, mrp, images, stock, min_order_qty, unit, bulk_pricing_tiers)')
      .eq('user_id', user.id);
    if (error) return NextResponse.json({ error: 'Failed to fetch cart' }, { status: 500 });
    return NextResponse.json({ items: data ?? [] });
  } catch (err) {
    console.error('[Cart GET]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!isTrustedMutation(request)) return forbidden();
    const { supabase, user } = await authed();
    if (!user) return unauthorized();
    const parsed = AddSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: 'A valid product_id and quantity are required' }, { status: 400 });
    const { product_id, quantity } = parsed.data;

    const { data: product } = await supabase
      .from('products')
      .select('id, stock, min_order_qty')
      .eq('id', product_id)
      .eq('is_active', true)
      .maybeSingle();
    if (!product) return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    if (quantity < Number(product.min_order_qty ?? 1)) {
      return NextResponse.json({ error: `Minimum order quantity is ${product.min_order_qty}` }, { status: 400 });
    }
    if (Number(product.stock) < quantity) return NextResponse.json({ error: 'Insufficient stock' }, { status: 400 });

    const { data, error } = await supabase
      .from('cart_items')
      .upsert({ user_id: user.id, product_id, quantity, updated_at: new Date().toISOString() }, { onConflict: 'user_id,product_id' })
      .select()
      .single();
    if (error) return NextResponse.json({ error: 'Failed to add to cart' }, { status: 500 });
    return NextResponse.json({ item: data }, { status: 201 });
  } catch (err) {
    console.error('[Cart POST]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    if (!isTrustedMutation(request)) return forbidden();
    const { supabase, user } = await authed();
    if (!user) return unauthorized();
    const parsed = PatchSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: 'item_id and quantity required' }, { status: 400 });
    const { item_id, quantity } = parsed.data;

    if (quantity <= 0) {
      await supabase.from('cart_items').delete().eq('id', item_id).eq('user_id', user.id);
      return NextResponse.json({ success: true, deleted: true });
    }
    const { data, error } = await supabase
      .from('cart_items')
      .update({ quantity, updated_at: new Date().toISOString() })
      .eq('id', item_id)
      .eq('user_id', user.id)
      .select()
      .maybeSingle();
    if (error || !data) return NextResponse.json({ error: 'Failed to update cart' }, { status: 400 });
    return NextResponse.json({ item: data });
  } catch (err) {
    console.error('[Cart PATCH]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    if (!isTrustedMutation(request)) return forbidden();
    const { supabase, user } = await authed();
    if (!user) return unauthorized();
    const itemId = new URL(request.url).searchParams.get('item_id');
    if (!itemId) return NextResponse.json({ error: 'item_id required' }, { status: 400 });
    const { error } = await supabase.from('cart_items').delete().eq('id', itemId).eq('user_id', user.id);
    if (error) return NextResponse.json({ error: 'Failed to remove item' }, { status: 500 });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('[Cart DELETE]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
