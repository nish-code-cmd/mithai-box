import { z } from 'zod';
import { nullableNumber, nullableString } from '@/lib/api';

export const CategoryInputSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().max(140).optional(),
  description: nullableString.optional(),
  imageUrl: nullableString.optional(),
  sortOrder: z.coerce.number().int().min(0).max(9999).optional(),
  isActive: z.boolean().optional(),
});

const dateOrNull = z.preprocess((v) => (v === '' || v === undefined ? null : v), z.string().datetime({ offset: true }).or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).nullable());

export const CouponInputSchema = z
  .object({
    code: z.string().trim().toUpperCase().min(3).max(40).regex(/^[A-Z0-9_-]+$/, 'Code may only contain letters, numbers, - and _'),
    // Accept legacy aliases from older UI: percentage -> percent, fixed -> flat
    type: z.preprocess(
      (v) => (v === 'percentage' ? 'percent' : v === 'fixed' ? 'flat' : v),
      z.enum(['percent', 'flat'])
    ),
    value: z.coerce.number().gt(0),
    min_order: z.coerce.number().min(0).default(0),
    max_discount: nullableNumber.optional(),
    usage_limit: z.preprocess((v) => (v === '' || v === undefined ? null : v), z.coerce.number().int().min(1).nullable()).optional(),
    valid_from: dateOrNull.optional(),
    expires_at: dateOrNull.optional(),
    description: nullableString.optional(),
    is_active: z.boolean().default(true),
  })
  .refine((c) => c.type !== 'percent' || c.value <= 100, { message: 'A percentage discount cannot exceed 100', path: ['value'] });
