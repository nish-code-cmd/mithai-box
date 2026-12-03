import { describe, it, expect, vi, beforeEach } from 'vitest';
import { esc, sendWelcomeEmail, sendNewsletterWelcomeEmail, sendNewEnquiryAlert, sendWholesaleEnquiryConfirmation, sendDispatchNotificationEmail, sendSafely } from '@/lib/email';

// NODE_ENV=test routes sendEmail to the mock sender, which logs instead of calling Resend.
describe('email', () => {
  let log: ReturnType<typeof vi.spyOn>;
  beforeEach(() => { log = vi.spyOn(console, 'log').mockImplementation(() => {}); });

  it('escapes HTML in user supplied values', () => {
    expect(esc('<script>"x"&\'</script>')).toBe('&lt;script&gt;&quot;x&quot;&amp;&#39;&lt;/script&gt;');
  });

  it('sends branded welcome, newsletter, enquiry and dispatch emails', async () => {
    await sendWelcomeEmail('a@b.com', 'Asha');
    await sendNewsletterWelcomeEmail('a@b.com');
    await sendNewEnquiryAlert({ reference: 'ABC12345', name: 'Ravi', email: 'r@x.com', phone: '9999999999' });
    await sendWholesaleEnquiryConfirmation('r@x.com', { contactName: 'Ravi', referenceNumber: 'ABC12345' });
    await sendDispatchNotificationEmail('r@x.com', { customerName: 'Ravi', orderNumber: 'MB-1', courier: 'DTDC', trackingNumber: 'T1' });
    const subjects = log.mock.calls.map((c: unknown[]) => (c[1] as { subject: string }).subject);
    expect(subjects).toHaveLength(5);
    for (const s of subjects) { expect(s).not.toMatch(/MithaiBoxes|Perfect Pack/); }
    expect(subjects[0]).toContain('Mithai Box Wala');
  });

  it('sendSafely swallows failures', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    await expect(sendSafely('x', async () => { throw new Error('boom'); })).resolves.toBeUndefined();
    expect(err).toHaveBeenCalled();
  });
});
