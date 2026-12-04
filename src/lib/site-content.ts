import { unstable_cache } from 'next/cache';
import { getAdminClient } from '@/lib/supabase/admin';
import { mergeSiteProfile, DEFAULT_SITE_PROFILE, type SiteProfile } from '@/lib/site-profile';

export const SITE_CONTENT_TAG = 'site-content';

const load = unstable_cache(
  async () => {
    const { data, error } = await getAdminClient().from('settings').select('value').eq('key', 'site_content').maybeSingle();
    if (error) throw new Error(error.message); // thrown errors are not cached, so a blip does not stick for minutes
    return (data?.value ?? {}) as Record<string, unknown>;
  },
  ['site-content-v1'],
  { revalidate: 300, tags: [SITE_CONTENT_TAG] },
);

/** Server-side: the live site profile (verified defaults + the owner's saved edits). Never throws; falls back to the defaults. */
export async function getSiteProfile(): Promise<SiteProfile> {
  try {
    return mergeSiteProfile(await load());
  } catch {
    return DEFAULT_SITE_PROFILE;
  }
}

/** Raw saved overrides (uncached) for the admin editor. */
export async function getSiteContentRaw(): Promise<Record<string, unknown>> {
  try {
    const { data } = await getAdminClient().from('settings').select('value').eq('key', 'site_content').maybeSingle();
    return (data?.value ?? {}) as Record<string, unknown>;
  } catch {
    return {};
  }
}
