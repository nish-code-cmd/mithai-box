import { NextRequest } from 'next/server';
import { guardAdmin } from '@/lib/auth/admin-guard';
import { getAdminClient } from '@/lib/supabase/admin';
import { fail, ok } from '@/lib/api';
import { CouponInputSchema } from '@/lib/admin-schemas';


export async function GET(request: NextRequest) {
  const g = await guardAdmin(request);
  if (!g.ok) return g.response;
  const { data, error } = await getAdminClient().from('coupons').select('*').order('created_at', { ascending: false });
  if (error) return fail(error.message, 500);
  return ok(data ?? []);
}

export async function POST(request: NextRequest) {
  const g = await guardAdmin(request);
  if (!g.ok) return g.response;
  try {
    const parsed = CouponInputSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail(`${parsed.error.issues[0]?.path.join('.') || 'input'}: ${parsed.error.issues[0]?.message}`);
    const { data, error } = await getAdminClient().from('coupons').insert(parsed.data).select().single();
    if (error) return fail(error.code === '23505' ? 'A coupon with this code already exists' : error.message, error.code === '23505' ? 409 : 400);
    return ok(data, { status: 201 });
  } catch (err) {
    console.error('[Admin Coupons POST]', err);
    return fail('Internal server error', 500);
  }
}
