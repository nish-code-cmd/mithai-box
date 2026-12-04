import { z } from 'zod';

const clean = (max: number) => z.string().trim().max(max);
const blankToUndef = (v: unknown) => (typeof v === 'string' && v.trim() === '' ? undefined : v);

/** Saved-address input. Accepts both the checkout field names and the short DB names. */
export const AddressInput = z
  .object({
    fullName: clean(100).optional(), name: clean(100).optional(),
    phone: z.string().trim().regex(/^[+\d][\d\s-]{6,17}$/, 'Enter a valid phone number'),
    addressLine1: clean(200).optional(), line1: clean(200).optional(),
    addressLine2: z.preprocess(blankToUndef, clean(200).optional()), line2: z.preprocess(blankToUndef, clean(200).optional()),
    city: clean(80).min(2, 'Enter the city'),
    state: clean(80).min(2, 'Enter the state'),
    pincode: z.string().trim().regex(/^[1-9]\d{5}$/, 'Enter a valid 6-digit pincode'),
    isDefault: z.boolean().optional(),
  })
  .transform((b) => ({
    name: (b.fullName || b.name || '').trim(),
    phone: b.phone,
    line1: (b.addressLine1 || b.line1 || '').trim(),
    line2: b.addressLine2 || b.line2 || null,
    city: b.city, state: b.state, pincode: b.pincode,
    isDefault: !!b.isDefault,
  }))
  .refine((b) => b.name.length >= 2, { message: 'Enter the full name', path: ['fullName'] })
  .refine((b) => b.line1.length >= 3, { message: 'Enter the street address', path: ['addressLine1'] });

export const MAX_SAVED_ADDRESSES = 10;
