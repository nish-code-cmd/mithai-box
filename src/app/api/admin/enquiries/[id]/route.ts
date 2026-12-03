import { NextRequest } from 'next/server';
import { z } from 'zod';
import { guardAdmin } from '@/lib/auth/admin-guard';
import { getAdminClient } from '@/lib/supabase/admin';
import { fail, ok } from '@/lib/api';
import { signedArtworkUrl } from '@/lib/storage';

type Params = { params: Promise<{ id: string }> };

const UpdateSchema = z.object({
  status: z.enum(['new', 'contacted', 'quoted', 'closed']).optional(),
  admin_notes: z.string().trim().max(4000).nullable().optional(),
});

/** Resolve the stored artwork reference to a downloadable URL (private bucket => short-lived signed URL). */
async function withArtworkLink<T extends { artwork_url?: string | null }>(row: T) {
  if (!row.artwork_url) return { ...row, artwork_download_url: null as string | null };
  if (/^https?:\/\//i.test(row.artwork_url)) return { ...row, artwork_download_url: row.artwork_url };
  return { ...row, artwork_download_url: await signedArtworkUrl(row.artwork_url) };
}

export async function GET(request: NextRequest, { params }: Params) {
  const g = await guardAdmin(request);
  if (!g.ok) return g.response;
  const { id } = await params;
  const { data, error } = await getAdminClient().from('wholesale_enquiries').select('*').eq('id', id).maybeSingle();
  if (error || !data) return fail('Enquiry not found', 404);
  return ok(await withArtworkLink(data));
}

export async function PUT(request: NextRequest, { params }: Params) {
  const g = await guardAdmin(request);
  if (!g.ok) return g.response;
  try {
    const { id } = await params;
    const parsed = UpdateSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Invalid input');
    if (Object.keys(parsed.data).length === 0) return fail('Nothing to update');

    const { data, error } = await getAdminClient()
      .from('wholesale_enquiries')
      .update({ ...parsed.data, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();
    if (error || !data) return fail('Enquiry not found or update failed');
    return ok(await withArtworkLink(data));
  } catch (err) {
    console.error('[Admin Enquiry PUT]', err);
    return fail('Internal server error', 500);
  }
}
