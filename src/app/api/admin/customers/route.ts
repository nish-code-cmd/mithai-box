import { NextRequest } from 'next/server';
import { guardAdmin } from '@/lib/auth/admin-guard';
import { getAdminClient } from '@/lib/supabase/admin';
import { fail, ok, parsePaging, safeSearch } from '@/lib/api';

export async function GET(request: NextRequest) {
  const g = await guardAdmin(request);
  if (!g.ok) return g.response;
  try {
    const sp = new URL(request.url).searchParams;
    const { page, limit, from, to } = parsePaging(sp);
    const search = safeSearch(sp.get('search') ?? '');

    let query = getAdminClient()
      .from('profiles')
      .select('*', { count: 'exact' })
      .eq('role', 'customer')
      .order('created_at', { ascending: false })
      .range(from, to);
    if (search) query = query.or(`name.ilike.%${search}%,email.ilike.%${search}%,phone.ilike.%${search}%,company.ilike.%${search}%`);

    const { data, count, error } = await query;
    if (error) return fail(error.message, 500);
    return ok({ items: data ?? [], total: count ?? 0, page, limit, totalPages: Math.ceil((count ?? 0) / limit) });
  } catch (err) {
    console.error('[Admin Customers GET]', err);
    return fail('Internal server error', 500);
  }
}
