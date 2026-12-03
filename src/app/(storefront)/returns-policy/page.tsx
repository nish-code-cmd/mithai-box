import type { Metadata } from 'next';
import { LegalPage } from '@/components/content/LegalPage';
import { BUSINESS } from '@/lib/constants';

export const metadata: Metadata = {
  title: 'Return Policy',
  description: 'Return and damage-claim policy for Mithai Box Wala packaging orders.',
  alternates: { canonical: '/returns-policy' },
};

export default function Page() {
  return (
    <LegalPage
      title="Return Policy"
      updated="December 2026"
      intro="Our boxes are manufactured to order in bulk, so returns are limited. Please check quantity, size and design before you confirm an order."
      sections={[
        { heading: 'No returns after dispatch', body: <p>Once an order has been dispatched from the factory it cannot be returned.</p> },
        { heading: 'Damaged or incorrect goods', body: <p>If your order arrives damaged or does not match what you ordered, contact us as soon as you receive it with your order number and clear photos of the cartons and the boxes, and we will review it with you.</p> },
        { heading: 'Customised orders', body: <p>Boxes printed or made to your own artwork and dimensions are produced specifically for you and cannot be resold, so please approve proofs carefully.</p> },
        { heading: 'Contact', body: <p><a className="text-[#681C2D] underline" href={`mailto:${BUSINESS.email}`}>{BUSINESS.email}</a> ({BUSINESS.officeHours}).</p> },
      ]}
    />
  );
}
