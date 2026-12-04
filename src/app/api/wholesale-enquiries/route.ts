import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdminClient } from '@/lib/supabase/admin';
import { consumePersistentRateLimit } from '@/lib/security/rate-limit';
import { getClientIp, isTrustedMutation } from '@/lib/security/request';
import { getSiteProfile } from '@/lib/site-content';
import { sendNewEnquiryAlert, sendSafely, sendWholesaleEnquiryConfirmation } from '@/lib/email';

const opt = (max: number) => z.preprocess((v) => (typeof v === 'string' && v.trim() === '' ? undefined : v), z.string().trim().max(max).optional());

const Schema = z.object({
  name: opt(120),
  contactName: opt(120),
  email: z.string().trim().toLowerCase().email('Please enter a valid email').max(254),
  phone: opt(20),
  company: opt(160),
  companyName: opt(160),
  message: opt(3000),
  boxType: opt(120),
  productInterest: opt(120),
  customizationRequirements: opt(2000),
  destination: opt(160),
  requiredDeliveryDate: opt(40),
  quantity: z.preprocess((v) => (v === '' || v == null ? undefined : v), z.coerce.number().int().min(1).max(10_000_000).optional()),
  estimatedQuantity: z.preprocess((v) => (v === '' || v == null ? undefined : v), z.coerce.number().int().min(1).max(10_000_000).optional()),
  // Path returned by /api/wholesale-enquiries/upload (private bucket). Must live under the enquiries/ folder.
  artworkPath: z.preprocess((v) => (v === '' ? undefined : v), z.string().regex(/^enquiries\/[a-zA-Z0-9/_.-]+$/).max(200).optional()),
  website: z.string().optional(), // honeypot
});

export async function POST(request: NextRequest) {
  try {
    if (!isTrustedMutation(request)) return NextResponse.json({ success: false, error: 'Invalid request origin' }, { status: 403 });
    const parsed = Schema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'Invalid input' }, { status: 400 });
    const b = parsed.data;
    if (b.website) return NextResponse.json({ success: true, message: 'Your wholesale enquiry has been submitted successfully.' });

    const contactPerson = b.contactName || b.name;
    if (!contactPerson) return NextResponse.json({ success: false, error: 'Name and email are required' }, { status: 400 });

    const rl = await consumePersistentRateLimit({ namespace: 'enquiry', identifier: getClientIp(request), limit: 6, windowMs: 60 * 60 * 1000 });
    if (!rl.allowed) return NextResponse.json({ success: false, error: 'Too many enquiries. Please try again later.' }, { status: 429 });

    const { data, error } = await getAdminClient()
      .from('wholesale_enquiries')
      .insert({
        name: contactPerson,
        email: b.email,
        phone: b.phone ?? null,
        company: b.companyName || b.company || null,
        message: [
          b.message,
          b.customizationRequirements && `Customisation: ${b.customizationRequirements}`,
          b.destination && `Destination: ${b.destination}`,
          b.requiredDeliveryDate && `Required by: ${b.requiredDeliveryDate}`,
        ].filter(Boolean).join('\n') || null,
        box_type: b.boxType ?? b.productInterest ?? null,
        quantity: b.quantity ?? b.estimatedQuantity ?? null,
        artwork_url: b.artworkPath ?? null,
        status: 'new',
      })
      .select('id')
      .single();
    if (error || !data) {
      console.error('[Wholesale Enquiry]', error?.message);
      return NextResponse.json({ success: false, error: 'Failed to record enquiry' }, { status: 500 });
    }
    const referenceNumber = String(data.id).slice(0, 8).toUpperCase();
    // Confirmation to the customer and an alert to the owners. Email trouble never fails the enquiry.
    const site = await getSiteProfile();
    await Promise.all([
      sendSafely('enquiry-confirmation', () => sendWholesaleEnquiryConfirmation(b.email, { contactName: contactPerson, referenceNumber })),
      sendSafely('enquiry-alert', () => sendNewEnquiryAlert({ reference: referenceNumber, name: contactPerson, email: b.email, phone: b.phone, company: b.companyName || b.company, boxType: b.boxType ?? b.productInterest, quantity: b.quantity ?? b.estimatedQuantity, message: b.message }, site.email)),
    ]);
    return NextResponse.json({ success: true, message: 'Your wholesale enquiry has been submitted successfully.', enquiryId: data.id, referenceNumber: String(data.id).slice(0, 8).toUpperCase() });
  } catch (err) {
    console.error('[Wholesale Enquiry]', err);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
