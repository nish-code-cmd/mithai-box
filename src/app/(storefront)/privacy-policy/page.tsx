import type { Metadata } from 'next';
import { LegalPage } from '@/components/content/LegalPage';
import { BUSINESS } from '@/lib/constants';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'How Mithai Box Wala collects, uses and protects your personal information.',
  alternates: { canonical: '/privacy-policy' },
};

export default function Page() {
  return (
    <LegalPage
      title="Privacy Policy"
      updated="December 2026"
      intro={`This policy explains what personal information ${BUSINESS.brand} (${BUSINESS.manufacturer}) collects through this website and how it is used.`}
      sections={[
        { heading: 'Information we collect', body: <p>Account details (name, email, phone), delivery and billing addresses, order history, wishlist and cart contents, and the details you send in wholesale, contact or newsletter forms.</p> },
        { heading: 'How we use it', body: <p>To create and secure your account, process and deliver orders, send order updates, respond to enquiries, and (only if you subscribe) send newsletters. We do not sell your personal information.</p> },
        { heading: 'Payments', body: <p>Payments are processed by Razorpay. Card and bank details are entered on Razorpay&apos;s secure pages and are never stored on our servers.</p> },
        { heading: 'Service providers', body: <p>We use Supabase for our database, authentication and file storage, and Vercel for hosting. They process data only to provide those services.</p> },
        { heading: 'Cookies', body: <p>We use essential cookies to keep you signed in and secure. Your cart is stored in your browser.</p> },
        { heading: 'Your choices', body: <p>You can ask us to correct or delete your account data, or to unsubscribe from emails, by writing to <a className="text-[#681C2D] underline" href={`mailto:${BUSINESS.email}`}>{BUSINESS.email}</a>.</p> },
      ]}
    />
  );
}
