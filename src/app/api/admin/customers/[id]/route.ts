import { NextRequest } from 'next/server';
import { z } from 'zod';
import { guardAdmin } from '@/lib/auth/admin-guard';
import { getAdminClient } from '@/lib/supabase/admin';
import { fail, ok } from '@/lib/api';

type Params = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, { params }: Params) {
  const g = await guardAdmin(request);
  if (!g.ok) return g.response;
  try {
    const { id } = await params;
    const admin = getAdminClient();
    const [profile, orders, addresses] = await Promise.all([
      admin.from('profiles').select('*').eq('id', id).maybeSingle(),
      admin.from('orders').select('*').eq('user_id', id).order('created_at', { ascending: false }).limit(20),
      admin.from('addresses').select('*').eq('user_id', id),
    ]);
    if (!profile.data) return fail('Customer not found', 404);
    return ok({ customer: profile.data, orders: orders.data ?? [], addresses: addresses.data ?? [] });
  } catch (err) {
    console.error('[Admin Customer GET]', err);
    return fail('Internal server error', 500);
  }
}

/** Activate / deactivate a customer account. */
export async function PATCH(request: NextRequest, { params }: Params) {
  const g = await guardAdmin(request);
  if (!g.ok) return g.response;
  const parsed = z.object({ is_active: z.boolean() }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail('is_active (boolean) is required');
  const { id } = await params;
  const admin = getAdminClient();
  const { data: target } = await admin.from('profiles').select('role').eq('id', id).maybeSingle();
  if (!target) return fail('Customer not found', 404);
  if (target.role !== 'customer') return fail('Only customer accounts can be changed here', 403);
  const { data, error } = await admin.from('profiles').update({ is_active: parsed.data.is_active }).eq('id', id).select().single();
  if (error) return fail(error.message, 500);
  return ok(data);
}
