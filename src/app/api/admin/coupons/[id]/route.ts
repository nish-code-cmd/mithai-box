import { NextRequest } from 'next/server';
import { guardAdmin } from '@/lib/auth/admin-guard';
import { getAdminClient } from '@/lib/supabase/admin';
import { fail, ok } from '@/lib/api';
import { CouponInputSchema } from '@/lib/admin-schemas';

type Params = { params: Promise<{ id: string }> };

export async function PUT(request: NextRequest, { params }: Params) {
  const g = await guardAdmin(request);
  if (!g.ok) return g.response;
  try {
    const { id } = await params;
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') return fail('Invalid request');

    // Simple toggle path used by the list UI
    if (Object.keys(body).length === 1 && typeof body.is_active === 'boolean') {
      const { data, error } = await getAdminClient().from('coupons').update({ is_active: body.is_active }).eq('id', id).select().single();
      if (error || !data) return fail('Coupon not found or update failed');
      return ok(data);
    }

    const parsed = CouponInputSchema.safeParse(body);
    if (!parsed.success) return fail(`${parsed.error.issues[0]?.path.join('.') || 'input'}: ${parsed.error.issues[0]?.message}`);
    const { data, error } = await getAdminClient().from('coupons').update(parsed.data).eq('id', id).select().single();
    if (error || !data) return fail(error?.code === '23505' ? 'A coupon with this code already exists' : 'Coupon not found or update failed');
    return ok(data);
  } catch (err) {
    console.error('[Admin Coupon PUT]', err);
    return fail('Internal server error', 500);
  }
}

export async function DELETE(request: NextRequest, { params }: Params) {
  const g = await guardAdmin(request);
  if (!g.ok) return g.response;
  const { id } = await params;
  const { error } = await getAdminClient().from('coupons').update({ is_active: false }).eq('id', id);
  if (error) return fail(error.message);
  return ok({ message: 'Coupon deactivated successfully' });
}
