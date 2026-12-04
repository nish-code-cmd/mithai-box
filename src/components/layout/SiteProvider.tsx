'use client';

import { createContext, useContext } from 'react';
import { DEFAULT_SITE_PROFILE, type SiteProfile } from '@/lib/site-profile';

const SiteContext = createContext<SiteProfile>(DEFAULT_SITE_PROFILE);

/** Gives client components (header, footer, announcement bar) the owner-edited site details. */
export function SiteProvider({ value, children }: { value: SiteProfile; children: React.ReactNode }) {
  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
}

export const useSite = () => useContext(SiteContext);
