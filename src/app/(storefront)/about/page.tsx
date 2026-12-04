import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Factory, Leaf, Palette, Truck, Target, Quote, Phone, Mail, MapPin, Gift } from 'lucide-react';
import { BUSINESS, CATEGORIES } from '@/lib/constants';
import { getSiteProfile } from '@/lib/site-content';
import { JsonLd } from '@/components/seo/JsonLd';
import { breadcrumbJsonLd } from '@/lib/seo';
import Reveal from '@/components/ui/Reveal';
import { CountUp } from '@/components/home/CountUp';

export const metadata: Metadata = {
  title: 'About Us — Sweet Box Manufacturer in Mirzapur',
  description: `${BUSINESS.brand} is a leading, trusted name in manufacturing premium sweet (mithai) boxes. Made by ${BUSINESS.manufacturer} in Mirzapur, Uttar Pradesh, with over 40 years of experience.`,
  alternates: { canonical: '/about' },
};

const FEATURES = [
  { icon: Factory, title: 'Advanced production unit', text: 'A modern, fully equipped manufacturing unit where premium-quality sweet boxes are produced under the supervision of advanced machinery and skilled artisans.', img: '/images/slides/signature.webp' },
  { icon: Leaf, title: 'Superior quality material', text: 'We use food-grade, eco-friendly, high-quality paper board so your sweets remain safe, hygienic and fresh for a longer duration.', img: '/images/categories/sweet-boxes.webp' },
  { icon: Palette, title: 'Diverse designs and customization', text: 'A wide range of shapes, colours and attractive designs, from traditional and modern boxes to window boxes, tailored for Diwali, Rakshabandhan, Bhai Dooj, Holi, weddings, birthdays and corporate gifting. Custom branding and logo printing to your specifications.', img: '/images/categories/customized-packaging.webp' },
  { icon: Truck, title: 'Affordable pricing, timely delivery', text: 'Competitive and reasonable prices for both bulk and retail orders, backed by a robust supply chain that delivers every order on time.', img: '/images/slides/festive.webp' },
];

const STATS = [
  { to: 40, suffix: '+', label: 'Years of experience' },
  { to: CATEGORIES.length, suffix: '', label: 'Packaging categories' },
  { to: 500, suffix: '+', label: 'Minimum bulk order' },
  { to: 2, suffix: ' days', label: 'Dispatch after confirmation' },
];

export default async function AboutPage() {
  const site = await getSiteProfile();
  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'About Us', path: '/about' }])} />
      <div className="bg-[#FAF7F0]">
        {/* Hero */}
        <section className="relative isolate overflow-hidden bg-[#2D0B13] text-white">
          <Image src="/images/slides/signature.webp" alt="" fill priority sizes="100vw" className="-z-20 object-cover opacity-45" />
          <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(100deg,rgba(45,11,19,0.95)_0%,rgba(45,11,19,0.75)_55%,rgba(45,11,19,0.35)_100%)]" />
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 md:py-28">
            <Reveal><span className="inline-flex items-center gap-2 rounded-full border border-[#C6A46A]/40 bg-white/5 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#E3C88F]"><Gift size={14} aria-hidden />About {site.manufacturer}</span></Reveal>
            <Reveal delay={80}><h1 className="mt-5 max-w-3xl font-display text-4xl font-bold leading-[1.08] sm:text-5xl md:text-6xl">Welcome to <span className="text-[#E3C88F]">{site.manufacturer}</span>, home of {site.brand}.</h1></Reveal>
            <Reveal delay={160}><p className="mt-5 max-w-2xl text-base leading-relaxed text-white/80 sm:text-lg">A leading and trusted name in the manufacturing and production of high-quality, attractive and desirable sweet boxes (mithai boxes), with over 40 years of success.</p></Reveal>
            <Reveal delay={240}>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/wholesale" className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-br from-[#C6A46A] to-[#E3C88F] px-6 py-3.5 text-sm font-bold text-[#2D0B13] shadow-lg transition hover:-translate-y-0.5">Request Bulk Quote <ArrowRight size={16} aria-hidden /></Link>
                <Link href="/contact" className="inline-flex items-center gap-2 rounded-xl border border-white/35 px-6 py-3.5 text-sm font-semibold transition hover:bg-white/10">Contact Us</Link>
              </div>
            </Reveal>
          </div>
        </section>

        {/* Stats */}
        <section aria-label="At a glance" className="relative z-10 mx-auto -mt-10 max-w-5xl px-4 sm:px-6">
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-[#EDE4D6] bg-[#EDE4D6] shadow-[0_20px_50px_-20px_rgba(45,11,19,0.35)] md:grid-cols-4">
            {STATS.map((s) => (
              <div key={s.label} className="bg-white px-4 py-6 text-center">
                <dd className="font-display text-3xl font-bold text-[#681C2D] sm:text-4xl"><CountUp to={s.to} suffix={s.suffix} /></dd>
                <dt className="mt-1 text-xs font-medium uppercase tracking-wider text-stone-500">{s.label}</dt>
              </div>
            ))}
          </dl>
        </section>

        {/* Story */}
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 md:grid-cols-2 md:py-24">
          <Reveal direction="left">
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#B8955A]">Our story</span>
            <h2 className="mt-3 font-display text-3xl font-bold text-[#681C2D] sm:text-4xl">Packaging plays a crucial role in how sweets are presented.</h2>
            <p className="mt-4 text-[15px] leading-relaxed text-stone-600">Today, packaging decides the appeal and presentation of sweets. Keeping that in mind, we craft premium-designed, sturdy sweet boxes that elevate the elegance of your confections.</p>
            <p className="mt-3 text-[15px] leading-relaxed text-stone-600">{site.brand} is the consumer brand of {site.manufacturer}, led by {site.representatives.join(' and ')} in {site.address.city}, {site.address.state}. We make boxes for sweet shops, dry-fruit sellers, chocolatiers, wedding planners and corporate gifting.</p>
          </Reveal>
          <Reveal direction="right">
            <div className="relative aspect-[4/3] overflow-hidden rounded-3xl shadow-[0_30px_60px_-25px_rgba(45,11,19,0.45)]">
              <Image src="/images/categories/mithai-boxes.webp" alt="Premium mithai boxes made by Ajay Packers" fill sizes="(min-width:768px) 560px, 100vw" className="object-cover transition-transform duration-700 hover:scale-105" />
              <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#2D0B13]/55 via-transparent to-transparent" />
              <p className="absolute bottom-4 left-5 right-5 text-sm font-semibold text-white">Made in our own factory, {site.address.city}</p>
            </div>
          </Reveal>
        </section>

        {/* Features */}
        <section className="border-y border-[#EDE4D6] bg-white py-16 md:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <Reveal className="mx-auto max-w-2xl text-center">
              <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#B8955A]">Features and production highlights</span>
              <h2 className="mt-3 font-display text-3xl font-bold text-[#681C2D] sm:text-4xl">Why sweet makers choose us</h2>
            </Reveal>
            <div className="mt-12 grid gap-6 md:grid-cols-2">
              {FEATURES.map(({ icon: Icon, title, text, img }, i) => (
                <Reveal key={title} delay={(i % 2) * 90} className="group overflow-hidden rounded-3xl border border-[#EDE4D6] bg-[#FAF7F0] transition duration-300 hover:-translate-y-1 hover:shadow-[0_24px_50px_-24px_rgba(45,11,19,0.4)]">
                  <div className="relative h-44 overflow-hidden">
                    <Image src={img} alt="" fill sizes="(min-width:768px) 560px, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />
                    <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#2D0B13]/70 to-transparent" />
                    <span className="absolute left-5 top-5 flex h-11 w-11 items-center justify-center rounded-xl bg-white/90 text-[#681C2D] shadow"><Icon size={22} aria-hidden /></span>
                    <span className="absolute bottom-3 right-5 font-display text-5xl font-bold text-white/30">0{i + 1}</span>
                  </div>
                  <div className="p-6">
                    <h3 className="font-display text-xl font-bold text-[#24211F]">{title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-stone-600">{text}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* Vision */}
        <section className="relative isolate overflow-hidden bg-[#2D0B13] py-16 text-white md:py-24">
          <Image src="/images/slides/custom.webp" alt="" fill sizes="100vw" className="-z-20 object-cover opacity-20" />
          <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(70%_80%_at_50%_0%,rgba(198,164,106,0.18),transparent_60%),linear-gradient(180deg,rgba(45,11,19,0.7),rgba(45,11,19,0.85))]" />
          <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
            <Reveal><span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-[#E3C88F]"><Target size={15} aria-hidden />Our vision</span></Reveal>
            <Reveal delay={80}><p className="mt-5 font-display text-2xl font-semibold leading-snug sm:text-3xl md:text-4xl">Our primary mission is to elevate your brand value through exceptional packaging.</p></Reveal>
            <Reveal delay={160}><p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-white/75">We are committed to delivering top-notch and sustainable packaging solutions to our clients without ever compromising on quality.</p></Reveal>
            <Reveal delay={240}>
              <figure className="mx-auto mt-10 max-w-2xl rounded-2xl border border-[#C6A46A]/30 bg-white/5 p-6 backdrop-blur-sm">
                <Quote size={22} className="mx-auto text-[#C6A46A]" aria-hidden />
                <blockquote className="mt-3 font-display text-xl italic text-[#E3C88F] sm:text-2xl">{site.tagline}</blockquote>
              </figure>
            </Reveal>
          </div>
        </section>

        {/* What we make */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-24">
          <Reveal className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#B8955A]">What we make</span>
              <h2 className="mt-2 font-display text-3xl font-bold text-[#681C2D]">Boxes for every occasion</h2>
            </div>
            <Link href="/products" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#681C2D] hover:underline">Browse all products <ArrowRight size={15} aria-hidden /></Link>
          </Reveal>
          <ul className="mt-8 flex flex-wrap gap-2.5">
            {CATEGORIES.map((c) => (
              <li key={c.slug}><Link href={`/categories/${c.slug}`} className="inline-block rounded-full border border-[#EDE4D6] bg-white px-4 py-2 text-sm font-medium text-[#24211F] transition hover:-translate-y-0.5 hover:border-[#681C2D] hover:text-[#681C2D]">{c.name}</Link></li>
            ))}
          </ul>
        </section>

        {/* Contact strip */}
        <section className="border-t border-[#EDE4D6] bg-white py-12">
          <div className="mx-auto grid max-w-6xl gap-6 px-4 sm:px-6 md:grid-cols-3">
            <div className="flex gap-3"><MapPin className="mt-0.5 shrink-0 text-[#681C2D]" size={20} aria-hidden /><div><p className="text-[11px] uppercase tracking-wider text-stone-500">Factory</p><p className="text-sm font-medium">{site.address.full}</p></div></div>
            <div className="flex gap-3"><Phone className="mt-0.5 shrink-0 text-[#681C2D]" size={20} aria-hidden /><div><p className="text-[11px] uppercase tracking-wider text-stone-500">Call {site.representatives[0]} or {site.representatives[1]}</p><p className="text-sm font-medium">{site.phones.map((p, i) => <span key={p.tel}>{i > 0 && ', '}<a href={`tel:${p.tel}`} className="hover:text-[#681C2D]">{p.display}</a></span>)}</p></div></div>
            <div className="flex gap-3"><Mail className="mt-0.5 shrink-0 text-[#681C2D]" size={20} aria-hidden /><div><p className="text-[11px] uppercase tracking-wider text-stone-500">Email · GSTIN {site.gstin}</p><p className="text-sm font-medium"><a href={`mailto:${site.email}`} className="break-all hover:text-[#681C2D]">{site.email}</a></p></div></div>
          </div>
        </section>

        <section className="bg-[#681C2D] py-14 text-center text-white">
          <h2 className="font-display text-2xl font-bold sm:text-3xl">Planning a bulk or custom order?</h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-white/75">Tell us your box type, size and quantity and we will send a quote.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/wholesale" className="inline-flex items-center gap-2 rounded-xl bg-[#C6A46A] px-6 py-3 text-sm font-bold text-[#24211F] transition hover:bg-[#d4b57e]">Request Bulk Quote <ArrowRight size={16} aria-hidden /></Link>
            <Link href="/contact" className="inline-flex items-center gap-2 rounded-xl border border-white/40 px-6 py-3 text-sm font-semibold transition hover:bg-white/10">Contact Us</Link>
          </div>
        </section>
      </div>
    </>
  );
}
