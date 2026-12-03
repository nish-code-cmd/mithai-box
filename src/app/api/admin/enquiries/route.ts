import { NextRequest } from 'next/server';
import { guardAdmin } from '@/lib/auth/admin-guard';
import { getAdminClient } from '@/lib/supabase/admin';
import { fail, ok, parsePaging } from '@/lib/api';

const STATUSES = ['new', 'contacted', 'quoted', 'closed'];

export async function GET(request: NextRequest) {
  const g = await guardAdmin(request);
  if (!g.ok) return g.response;
  try {
    const sp = new URL(request.url).searchParams;
    const { page, limit, from, to } = parsePaging(sp);
    const status = sp.get('status');

    let query = getAdminClient()
      .from('wholesale_enquiries')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(from, to);
    if (status && STATUSES.includes(status)) query = query.eq('status', status);

    const { data, count, error } = await query;
    if (error) return fail(error.message, 500);
    return ok({ items: data ?? [], total: count ?? 0, page, limit, totalPages: Math.ceil((count ?? 0) / limit) });
  } catch (err) {
    console.error('[Admin Enquiries GET]', err);
    return fail('Internal server error', 500);
  }
}
