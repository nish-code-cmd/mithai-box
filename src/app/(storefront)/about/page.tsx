import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Factory, ShieldCheck, Truck, Palette } from 'lucide-react';
import { BUSINESS, CATEGORIES } from '@/lib/constants';
import { JsonLd } from '@/components/seo/JsonLd';
import { breadcrumbJsonLd } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'About Us — Packaging Manufacturer in Mirzapur',
  description: `${BUSINESS.brand} is backed by ${BUSINESS.manufacturer}, a packaging manufacturer in Mirzapur, Uttar Pradesh since 1984, making mithai, dry fruit, chocolate and wedding boxes.`,
  alternates: { canonical: '/about' },
};

const POINTS = [
  { icon: Factory, title: 'Made in our own factory', text: `Every box is manufactured by ${BUSINESS.manufacturer} in ${BUSINESS.address.city}, so you buy direct from the maker.` },
  { icon: Palette, title: 'Custom branding', text: 'Hot-foil, embossing, spot UV, custom sizes and cavity layouts for your shop or brand.' },
  { icon: ShieldCheck, title: 'Food-conscious materials', text: 'Boards and liners chosen for sweets, dry fruits and chocolates.' },
  { icon: Truck, title: 'Dispatch across India', text: 'Orders dispatch within 2 business days after confirmation and advance payment.' },
];

export default function AboutPage() {
  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'About Us', path: '/about' }])} />
      <div className="bg-[#FAF7F0]">
        <section className="mx-auto max-w-4xl px-4 py-14 text-center sm:px-6 md:py-20">
          <span className="text-xs font-bold uppercase tracking-widest text-[#B8955A]">Since 1984</span>
          <h1 className="mt-3 font-display text-4xl font-bold text-[#681C2D] sm:text-5xl">Packaging that makes every sweet feel special</h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-stone-600 sm:text-base">
            {BUSINESS.brand} is the consumer brand of {BUSINESS.manufacturer}, a packaging manufacturer in {BUSINESS.address.city}, {BUSINESS.address.state}, led by {BUSINESS.representatives.join(' and ')}. For more than {BUSINESS.experience} years we have made boxes for sweet shops, dry-fruit sellers, chocolatiers, wedding planners and corporate gifting.
          </p>
        </section>
        <section className="mx-auto grid max-w-6xl gap-5 px-4 pb-14 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          {POINTS.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-xl border border-[#EDE4D6] bg-white p-6">
              <Icon className="text-[#681C2D]" size={26} aria-hidden />
              <h2 className="mt-3 font-display text-lg font-bold text-[#24211F]">{title}</h2>
              <p className="mt-1 text-xs leading-relaxed text-stone-600">{text}</p>
            </div>
          ))}
        </section>
        <section className="border-t border-[#EDE4D6] bg-white py-12">
          <div className="mx-auto max-w-5xl px-4 sm:px-6">
            <h2 className="font-display text-2xl font-bold text-[#681C2D]">What we make</h2>
            <ul className="mt-4 flex flex-wrap gap-2">
              {CATEGORIES.map((c) => (
                <li key={c.slug}><Link href={`/categories/${c.slug}`} className="inline-block rounded-full border border-[#EDE4D6] px-4 py-1.5 text-xs font-medium text-[#24211F] transition-colors hover:border-[#681C2D] hover:text-[#681C2D]">{c.name}</Link></li>
              ))}
            </ul>
            <dl className="mt-8 grid gap-4 text-sm sm:grid-cols-3">
              <div><dt className="text-xs uppercase tracking-wider text-stone-500">Location</dt><dd className="font-medium">{BUSINESS.address.full}</dd></div>
              <div><dt className="text-xs uppercase tracking-wider text-stone-500">GSTIN</dt><dd className="font-medium">{BUSINESS.gstin}</dd></div>
              <div><dt className="text-xs uppercase tracking-wider text-stone-500">Hours</dt><dd className="font-medium">{BUSINESS.officeHours}</dd></div>
            </dl>
          </div>
        </section>
        <section className="bg-[#681C2D] py-12 text-center text-white">
          <h2 className="font-display text-2xl font-bold">Planning a bulk or custom order?</h2>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link href="/wholesale" className="inline-flex items-center gap-2 rounded-lg bg-[#C6A46A] px-6 py-3 text-sm font-bold text-[#24211F] hover:bg-[#d4b57e]">Request Bulk Quote <ArrowRight size={16} aria-hidden /></Link>
            <Link href="/contact" className="inline-flex items-center gap-2 rounded-lg border border-white/40 px-6 py-3 text-sm font-semibold hover:bg-white/10">Contact Us</Link>
          </div>
        </section>
      </div>
    </>
  );
}
