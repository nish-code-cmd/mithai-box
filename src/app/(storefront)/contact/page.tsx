import type { Metadata } from 'next';
import Link from 'next/link';
import { Mail, MapPin, Clock, FileText, Phone, MessageCircle, Navigation, ExternalLink } from 'lucide-react';
import { BUSINESS } from '@/lib/constants';
import { JsonLd } from '@/components/seo/JsonLd';
import { breadcrumbJsonLd } from '@/lib/seo';
import Reveal from '@/components/ui/Reveal';
import { ContactForm } from './ContactForm';

export const metadata: Metadata = {
  title: 'Contact Us',
  description: `Contact ${BUSINESS.brand} (${BUSINESS.manufacturer}), Mirzapur, Uttar Pradesh. Call ${BUSINESS.phones.map((p) => p.display).join(' or ')} for packaging enquiries, samples and bulk quotes.`,
  alternates: { canonical: '/contact' },
};

const MAP_QUERY = encodeURIComponent(`${BUSINESS.manufacturer}, ${BUSINESS.address.city}, ${BUSINESS.address.state} ${BUSINESS.address.pincode}, India`);
const MAP_EMBED = `https://www.google.com/maps?q=${MAP_QUERY}&z=13&output=embed`;
const MAP_LINK = `https://www.google.com/maps/search/?api=1&query=${MAP_QUERY}`;
const MAP_DIRECTIONS = `https://www.google.com/maps/dir/?api=1&destination=${MAP_QUERY}`;

export default function ContactPage() {
  const waText = encodeURIComponent(`Hello ${BUSINESS.brand}, I would like to enquire about packaging.`);
  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Contact', path: '/contact' }])} />
      <div className="bg-[#FAF7F0]">
        <section className="relative isolate overflow-hidden bg-[#2D0B13] text-white">
          <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(60%_90%_at_85%_0%,rgba(198,164,106,0.22),transparent_60%)]" />
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
            <Reveal><span className="text-xs font-bold uppercase tracking-[0.16em] text-[#E3C88F]">Get in touch</span></Reveal>
            <Reveal delay={80}><h1 className="mt-3 font-display text-4xl font-bold sm:text-5xl md:text-6xl">Contact Us</h1></Reveal>
            <Reveal delay={160}><p className="mt-4 max-w-2xl text-base leading-relaxed text-white/75">Questions about boxes, samples, custom branding or bulk pricing? Call, message or write to us and {BUSINESS.representatives.join(' or ')} will get back to you.</p></Reveal>
            <Reveal delay={240}>
              <div className="mt-7 flex flex-wrap gap-3">
                <a href={`tel:${BUSINESS.phones[0].tel}`} className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-br from-[#C6A46A] to-[#E3C88F] px-5 py-3 text-sm font-bold text-[#2D0B13] shadow-lg transition hover:-translate-y-0.5"><Phone size={16} aria-hidden />Call {BUSINESS.phones[0].display}</a>
                <a href={`https://wa.me/${BUSINESS.phones[0].wa}?text=${waText}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-white/35 px-5 py-3 text-sm font-semibold transition hover:bg-white/10"><MessageCircle size={16} aria-hidden />WhatsApp us</a>
              </div>
            </Reveal>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 md:py-16">
          <div className="grid gap-8 lg:grid-cols-5">
            <div className="space-y-4 lg:col-span-2">
              <Reveal as="div" className="rounded-2xl border border-[#EDE4D6] bg-white p-5 transition hover:shadow-md">
                <div className="flex gap-3.5"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#681C2D]/8 text-[#681C2D]"><Phone size={20} aria-hidden /></span>
                  <div><p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">Phone</p>
                    {BUSINESS.phones.map((p) => (<p key={p.tel}><a href={`tel:${p.tel}`} className="text-[15px] font-semibold text-[#24211F] hover:text-[#681C2D]">{p.display}</a></p>))}
                    <p className="mt-0.5 text-xs text-stone-500">{BUSINESS.representatives.join(' · ')}</p></div></div>
              </Reveal>
              <Reveal delay={70} className="rounded-2xl border border-[#EDE4D6] bg-white p-5 transition hover:shadow-md">
                <div className="flex gap-3.5"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#681C2D]/8 text-[#681C2D]"><Mail size={20} aria-hidden /></span>
                  <div className="min-w-0"><p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">Email</p>
                    <a href={`mailto:${BUSINESS.email}`} className="break-all text-[15px] font-semibold text-[#24211F] hover:text-[#681C2D]">{BUSINESS.email}</a>
                    <p className="mt-0.5 text-xs text-stone-500">{BUSINESS.website}</p></div></div>
              </Reveal>
              <Reveal delay={140} className="rounded-2xl border border-[#EDE4D6] bg-white p-5 transition hover:shadow-md">
                <div className="flex gap-3.5"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#681C2D]/8 text-[#681C2D]"><MapPin size={20} aria-hidden /></span>
                  <div><p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">Factory and office</p>
                    <p className="text-[15px] font-semibold text-[#24211F]">{BUSINESS.manufacturer}</p>
                    <p className="text-sm text-stone-600">{BUSINESS.address.full}</p>
                    <a href={MAP_DIRECTIONS} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#681C2D] hover:underline"><Navigation size={13} aria-hidden />Get directions</a></div></div>
              </Reveal>
              <Reveal delay={210} className="rounded-2xl border border-[#EDE4D6] bg-white p-5 transition hover:shadow-md">
                <div className="flex gap-3.5"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#681C2D]/8 text-[#681C2D]"><Clock size={20} aria-hidden /></span>
                  <div><p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">Hours</p><p className="text-sm font-medium text-[#24211F]">{BUSINESS.officeHours}</p>
                    <p className="mt-2 flex items-center gap-1.5 text-xs text-stone-500"><FileText size={13} aria-hidden />GSTIN {BUSINESS.gstin}</p></div></div>
              </Reveal>
            </div>
            <Reveal direction="right" className="lg:col-span-3"><ContactForm /></Reveal>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 md:pb-24">
          <Reveal className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div><span className="text-xs font-bold uppercase tracking-[0.16em] text-[#B8955A]">Find us</span><h2 className="mt-1 font-display text-3xl font-bold text-[#681C2D]">Visit our factory in Mirzapur</h2></div>
            <a href={MAP_LINK} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#681C2D] hover:underline">Open in Google Maps <ExternalLink size={14} aria-hidden /></a>
          </Reveal>
          <Reveal className="overflow-hidden rounded-3xl border border-[#EDE4D6] bg-white shadow-[0_24px_50px_-28px_rgba(45,11,19,0.4)]">
            <iframe title={`Map showing ${BUSINESS.manufacturer}, ${BUSINESS.address.city}`} src={MAP_EMBED} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="block h-[360px] w-full border-0 sm:h-[440px]" allowFullScreen />
          </Reveal>
          <p className="mt-3 text-xs text-stone-500">Prefer a call? We are happy to share exact directions. <Link href="/wholesale" className="font-semibold text-[#681C2D] hover:underline">Planning a bulk order?</Link></p>
        </section>
      </div>
    </>
  );
}
