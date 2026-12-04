import { NextRequest } from 'next/server';
import { z } from 'zod';
import { guardAdmin } from '@/lib/auth/admin-guard';
import { getAdminClient } from '@/lib/supabase/admin';
import { createAdminSessionToken, setAdminSessionCookie } from '@/lib/auth/session';
import { fail, ok } from '@/lib/api';

const ProfileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  phone: z.preprocess(
    (v) => (typeof v === 'string' && v.trim() === '' ? null : v),
    z.string().trim().regex(/^[+\d][\d\s-]{7,17}$/, 'Enter a valid phone number').nullable().optional(),
  ),
});

/** GET /api/admin/account — the signed-in admin's own profile. */
export async function GET(request: NextRequest) {
  const g = await guardAdmin(request);
  if (!g.ok) return g.response;
  const { data } = await getAdminClient().from('profiles').select('name, phone, role, created_at').eq('id', g.admin.id).maybeSingle();
  return ok({ id: g.admin.id, email: g.admin.email, role: g.admin.role, name: data?.name ?? g.admin.name, phone: data?.phone ?? '', createdAt: data?.created_at ?? null });
}

/** PUT /api/admin/account — update own display name and phone. Re-issues the session cookie so the new name shows at once. */
export async function PUT(request: NextRequest) {
  const g = await guardAdmin(request);
  if (!g.ok) return g.response;
  const body = await request.json().catch(() => null);
  const parsed = ProfileSchema.safeParse(body);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Invalid details');

  const { error } = await getAdminClient()
    .from('profiles')
    .update({ name: parsed.data.name, phone: parsed.data.phone ?? null })
    .eq('id', g.admin.id);
  if (error) return fail(error.message, 500);

  await setAdminSessionCookie(await createAdminSessionToken({ id: g.admin.id, email: g.admin.email, name: parsed.data.name, role: g.admin.role }));
  return ok({ name: parsed.data.name, phone: parsed.data.phone ?? '' });
}
