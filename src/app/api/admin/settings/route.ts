import { NextRequest } from 'next/server';
import { z } from 'zod';
import { guardAdmin } from '@/lib/auth/admin-guard';
import { getAdminClient } from '@/lib/supabase/admin';
import { fail, ok } from '@/lib/api';
import { revalidatePath, revalidateTag } from 'next/cache';
import { SiteContentSchema } from '@/lib/site-profile';
import { logAudit } from '@/lib/security/audit';
import { SITE_CONTENT_TAG } from '@/lib/site-content';

/** Keys the admin UI may write. Everything else is rejected. */
const EDITABLE_KEYS = ['business_info', 'commerce_rules', 'dispatch_notice', 'branding_assets', 'site_content'] as const;

const CommerceRulesSchema = z.object({
  free_shipping_threshold: z.coerce.number().min(0),
  standard_shipping_charge: z.coerce.number().min(0),
  gst_percent: z.coerce.number().min(0).max(100),
});

const BusinessInfoSchema = z
  .object({
    brand: z.string().max(120).optional(),
    legal_entity: z.string().max(160).optional(),
    gstin: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/, 'GSTIN format is invalid')
      .optional()
      .or(z.literal('')),
    email: z.string().email().optional().or(z.literal('')),
    address: z.string().max(400).optional(),
  })
  .passthrough();

export async function GET(request: NextRequest) {
  const g = await guardAdmin(request);
  if (!g.ok) return g.response;
  const { data, error } = await getAdminClient().from('settings').select('*');
  if (error) return fail(error.message, 500);
  return ok(data ?? []);
}

export async function PUT(request: NextRequest) {
  const g = await guardAdmin(request);
  if (!g.ok) return g.response;
  try {
    const body = await request.json().catch(() => null);
    const key = body?.key as (typeof EDITABLE_KEYS)[number];
    if (!EDITABLE_KEYS.includes(key)) return fail('This setting cannot be edited');

    let value: unknown = body.value;
    if (key === 'commerce_rules') {
      const p = CommerceRulesSchema.safeParse(value);
      if (!p.success) return fail(`${p.error.issues[0]?.path.join('.')}: ${p.error.issues[0]?.message}`);
      value = p.data;
    } else if (key === 'site_content') {
      const p = SiteContentSchema.safeParse(value ?? {});
      if (!p.success) return fail(`${p.error.issues[0]?.path.join('.') || 'value'}: ${p.error.issues[0]?.message}`);
      // Keep only the fields that were filled in; blanks mean "use the verified default".
      value = Object.fromEntries(Object.entries(p.data).filter(([, v]) => v !== undefined && !(Array.isArray(v) && v.length === 0)));
    } else if (key === 'business_info') {
      const p = BusinessInfoSchema.safeParse(value);
      if (!p.success) return fail(`${p.error.issues[0]?.path.join('.')}: ${p.error.issues[0]?.message}`);
      value = p.data;
    } else if (JSON.stringify(value ?? null).length > 20_000) {
      return fail('Setting value is too large');
    }

    const { data, error } = await getAdminClient()
      .from('settings')
      .upsert({ key, value, updated_at: new Date().toISOString() })
      .select()
      .single();
    if (error) return fail(error.message);
    await logAudit({ action: 'settings.updated', userId: g.admin.id, entity: 'settings', entityId: key, request });
    if (key === 'site_content') {
      // The public pages are cached: refresh them so the owner sees the change immediately.
      revalidateTag(SITE_CONTENT_TAG, 'max');
      revalidatePath('/', 'layout');
    }
    return ok(data);
  } catch (err) {
    console.error('[Admin Settings PUT]', err);
    return fail('Internal server error', 500);
  }
}
