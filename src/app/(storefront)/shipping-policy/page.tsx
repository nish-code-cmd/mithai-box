import type { Metadata } from 'next';
import { LegalPage } from '@/components/content/LegalPage';
import { BUSINESS } from '@/lib/constants';

export const metadata: Metadata = {
  title: 'Shipping Policy',
  description: 'Dispatch timelines, shipping charges and transport for packaging orders from Mithai Box Wala (Ajay Packers, Mirzapur).',
  alternates: { canonical: '/shipping-policy' },
};

export default function Page() {
  return (
    <LegalPage
      title="Shipping Policy"
      updated="December 2026"
      intro={`${BUSINESS.brand} ships packaging directly from the ${BUSINESS.manufacturer} factory in ${BUSINESS.address.city}, ${BUSINESS.address.state}, to destinations across India.`}
      sections={[
        { heading: 'Dispatch time', body: <p>Orders are dispatched within 2 business days of order confirmation. Orders received on Friday are dispatched the following Monday.</p> },
        { heading: 'Shipping charges', body: <p>Shipping is calculated on carton volume and destination and may be charged in addition to the product price. Where an order qualifies for free shipping, this is shown at checkout.</p> },
        { heading: 'Transport', body: <p>Orders travel with our logistics and transport partners. Courier name and tracking details are shared in your account once the order is dispatched.</p> },
        { heading: 'Payment before dispatch', body: <p>Orders are dispatched after full advance payment has been received.</p> },
        { heading: 'Questions', body: <p>Write to <a className="text-[#681C2D] underline" href={`mailto:${BUSINESS.email}`}>{BUSINESS.email}</a> ({BUSINESS.officeHours}).</p> },
      ]}
    />
  );
}
