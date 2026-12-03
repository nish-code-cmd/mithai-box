import type { Metadata } from 'next';
import { LegalPage } from '@/components/content/LegalPage';
import { BUSINESS } from '@/lib/constants';

export const metadata: Metadata = {
  title: 'Terms & Conditions',
  description: 'Terms of use and sale for Mithai Box Wala packaging products.',
  alternates: { canonical: '/terms' },
};

export default function Page() {
  return (
    <LegalPage
      title="Terms & Conditions"
      updated="December 2026"
      intro={`By using this website or placing an order with ${BUSINESS.brand} (${BUSINESS.manufacturer}, GSTIN ${BUSINESS.gstin}) you agree to these terms.`}
      sections={[
        { heading: 'Orders and pricing', body: <p>Prices are in Indian rupees and shown with applicable GST at checkout. Bulk pricing slabs apply automatically by quantity. We may decline or cancel an order in case of a pricing or stock error, with a full refund of any payment made.</p> },
        { heading: 'Payment', body: <p>Orders require full advance payment before dispatch, processed securely through Razorpay.</p> },
        { heading: 'Delivery and returns', body: <p>See our <a className="text-[#681C2D] underline" href="/shipping-policy">Shipping Policy</a> and <a className="text-[#681C2D] underline" href="/returns-policy">Return Policy</a>.</p> },
        { heading: 'Custom branding', body: <p>You confirm that artwork and logos you submit are yours to use. Colours may vary slightly between screen and print.</p> },
        { heading: 'Accounts', body: <p>Keep your password confidential. You are responsible for activity on your account.</p> },
        { heading: 'Governing law', body: <p>These terms are governed by the laws of India. Courts at Mirzapur, Uttar Pradesh have jurisdiction.</p> },
      ]}
    />
  );
}
