import type { Metadata } from 'next';
import { Mail, MapPin, Clock, FileText } from 'lucide-react';
import { BUSINESS } from '@/lib/constants';
import { JsonLd } from '@/components/seo/JsonLd';
import { breadcrumbJsonLd } from '@/lib/seo';
import { ContactForm } from './ContactForm';

export const metadata: Metadata = {
  title: 'Contact Us',
  description: `Contact ${BUSINESS.brand} (${BUSINESS.manufacturer}), Mirzapur, Uttar Pradesh for packaging enquiries, samples and bulk quotes.`,
  alternates: { canonical: '/contact' },
};

export default function ContactPage() {
  const rows = [
    { icon: Mail, label: 'Email', value: BUSINESS.email, href: `mailto:${BUSINESS.email}` },
    { icon: MapPin, label: 'Factory', value: BUSINESS.address.full },
    { icon: Clock, label: 'Hours', value: BUSINESS.officeHours },
    { icon: FileText, label: 'GSTIN', value: BUSINESS.gstin },
  ];
  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Contact', path: '/contact' }])} />
      <div className="bg-[#FAF7F0] py-12 md:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h1 className="font-display text-4xl font-bold text-[#681C2D] sm:text-5xl">Contact Us</h1>
          <p className="mt-2 max-w-2xl text-sm text-stone-600">Questions about boxes, samples, custom branding or bulk pricing? Send us a message and {BUSINESS.representatives.join(' or ')} will get back to you.</p>
          <div className="mt-10 grid gap-8 lg:grid-cols-5">
            <ul className="space-y-4 lg:col-span-2">
              {rows.map(({ icon: Icon, label, value, href }) => (
                <li key={label} className="flex gap-3 rounded-xl border border-[#EDE4D6] bg-white p-4">
                  <Icon size={20} className="mt-0.5 shrink-0 text-[#681C2D]" aria-hidden />
                  <div className="min-w-0"><p className="text-[11px] uppercase tracking-wider text-stone-500">{label}</p>
                    {href ? <a href={href} className="break-words text-sm font-medium text-[#24211F] hover:text-[#681C2D]">{value}</a> : <p className="break-words text-sm font-medium text-[#24211F]">{value}</p>}</div>
                </li>
              ))}
            </ul>
            <div className="lg:col-span-3"><ContactForm /></div>
          </div>
        </div>
      </div>
    </>
  );
}
