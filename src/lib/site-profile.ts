/**
 * Editable site content: the owner can change the tagline, contact details, announcement-bar messages and social
 * links from Admin → Settings. Overrides live in the `settings` table (key `site_content`); anything left blank
 * falls back to the verified defaults in `BUSINESS`. Pure helpers only (safe in client components and tests).
 */
import { z } from 'zod';
import { BUSINESS } from '@/lib/constants';

export type Phone = { display: string; tel: string; wa: string };

export type SiteProfile = {
  brand: string;
  manufacturer: string;
  gstin: string;
  email: string;
  website: string;
  phones: Phone[];
  address: { line1: string; city: string; state: string; pincode: string; country: string; full: string };
  representatives: string[];
  experience: number;
  tagline: string;
  officeHours: string;
  social: { instagram: string; facebook: string };
  announcements: string[];
};

export const DEFAULT_ANNOUNCEMENTS = [
  'Free shipping on orders above ₹15,000',
  'Bulk orders welcome — request a quote',
  'Direct factory pricing from Ajay Packers, Mirzapur',
  'Festive & wedding packaging — customise your design',
  'GSTIN registered · pan-India dispatch',
];

/** Turns "93357 44055", "+91 93357 44055" or "919335744055" into display / tel / WhatsApp forms, or null if it is not a valid Indian number. */
export function parsePhone(raw: string): Phone | null {
  const digits = (raw ?? '').replace(/\D/g, '');
  let ten = '';
  if (digits.length === 10) ten = digits;
  else if (digits.length === 12 && digits.startsWith('91')) ten = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith('0')) ten = digits.slice(1);
  if (!/^[6-9]\d{9}$/.test(ten)) return null;
  return { display: `+91 ${ten.slice(0, 5)} ${ten.slice(5)}`, tel: `+91${ten}`, wa: `91${ten}` };
}

const blank = (v: unknown) => (typeof v === 'string' && v.trim() === '' ? undefined : v);
const text = (max: number) => z.preprocess(blank, z.string().trim().max(max).optional());
const phone = z.preprocess(blank, z.string().trim().refine((v) => parsePhone(v) !== null, 'Enter a valid 10-digit Indian mobile number').optional());
const url = z.preprocess(blank, z.string().trim().max(200).refine((v) => /^https:\/\/[^\s]+$/i.test(v), 'Use a full link starting with https://').optional());

export const SiteContentSchema = z.object({
  tagline: text(160),
  email: z.preprocess(blank, z.string().trim().max(120).pipe(z.email('Enter a valid email address')).optional()),
  gstin: z.preprocess(
    (v) => (typeof v === 'string' ? (v.trim() === '' ? undefined : v.trim().toUpperCase()) : v),
    z.string().regex(/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/, 'GSTIN format is invalid').optional(),
  ),
  officeHours: text(120),
  address: text(240),
  phone1: phone,
  phone2: phone,
  instagram: url,
  facebook: url,
  announcements: z
    .array(z.string().trim().min(1).max(90))
    .max(6, 'Up to 6 announcements')
    .optional(),
});
export type SiteContent = z.infer<typeof SiteContentSchema>;

/** Merge saved overrides over the verified defaults. Unknown or empty values are ignored. */
export function mergeSiteProfile(overrides: Partial<Record<keyof SiteContent, unknown>> | null | undefined): SiteProfile {
  const o = SiteContentSchema.safeParse(overrides ?? {});
  const v: SiteContent = o.success ? o.data : {};
  const phones = [v.phone1, v.phone2].map((p) => (p ? parsePhone(p) : null)).filter((p): p is Phone => !!p);
  const ann = (v.announcements ?? []).filter(Boolean);
  return {
    brand: BUSINESS.brand,
    manufacturer: BUSINESS.manufacturer,
    gstin: v.gstin ?? BUSINESS.gstin,
    email: v.email ?? BUSINESS.email,
    website: BUSINESS.website,
    phones: phones.length ? phones : BUSINESS.phones.map((p) => ({ ...p })),
    address: { ...BUSINESS.address, full: v.address ?? BUSINESS.address.full },
    representatives: [...BUSINESS.representatives],
    experience: BUSINESS.experience,
    tagline: v.tagline ?? BUSINESS.tagline,
    officeHours: v.officeHours ?? BUSINESS.officeHours,
    social: { instagram: v.instagram ?? '', facebook: v.facebook ?? '' },
    announcements: ann.length ? ann : [...DEFAULT_ANNOUNCEMENTS],
  };
}

export const DEFAULT_SITE_PROFILE: SiteProfile = mergeSiteProfile({});
