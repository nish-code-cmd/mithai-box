'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronDown, MapPin, Mail, Phone, Clock, FileText, ArrowRight, Loader2, CheckCircle2, AlertCircle, Factory, ShieldCheck, Truck, BadgeCheck } from 'lucide-react';
import { useSite } from '@/components/layout/SiteProvider';

const FOOTER_LINKS = {
  Products: [
    { label: 'Mithai Boxes', href: '/categories/mithai-boxes' },
    { label: 'Dry Fruit Boxes', href: '/categories/dry-fruit-boxes' },
    { label: 'Chocolate Boxes', href: '/categories/chocolate-boxes' },
    { label: 'Wedding Boxes', href: '/categories/wedding-boxes' },
    { label: 'Gift Hampers', href: '/categories/gift-hampers' },
    { label: 'Cake Boxes', href: '/categories/cake-boxes' },
    { label: 'Corporate Gifting', href: '/corporate-gifting' },
  ],
  Company: [
    { label: 'About Us', href: '/about' },
    { label: 'Wholesale', href: '/wholesale' },
    { label: 'Custom Packaging', href: '/custom-packaging' },
    { label: 'Contact Us', href: '/contact' },
    { label: 'All Products', href: '/products' },
  ],
  Policies: [
    { label: 'Privacy Policy', href: '/privacy-policy' },
    { label: 'Terms & Conditions', href: '/terms' },
    { label: 'Shipping Policy', href: '/shipping-policy' },
    { label: 'Return Policy', href: '/returns-policy' },
  ],
} as const;

const TRUST = [
  { icon: Factory, title: 'Direct manufacturer', text: 'Factory pricing, Mirzapur' },
  { icon: ShieldCheck, title: 'Food-grade materials', text: 'Safe for sweets and dry fruit' },
  { icon: Truck, title: 'Pan-India dispatch', text: 'Bulk and single orders' },
  { icon: BadgeCheck, title: 'GST invoice', text: 'B2B-ready billing' },
];

export function Footer() {
  const site = useSite();
  const year = new Date().getFullYear();
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [msg, setMsg] = useState('');
  const [openCol, setOpenCol] = useState<string | null>(null);

  const subscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || status === 'loading') return;
    setStatus('loading');
    try {
      const res = await fetch('/api/newsletter', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: email.trim().toLowerCase() }) });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) { setStatus('success'); setMsg('Thank you for subscribing!'); setEmail(''); }
      else { setStatus('error'); setMsg(data.error || 'Could not subscribe. Please try again.'); }
    } catch {
      setStatus('error'); setMsg('Network error. Please try again.');
    }
  };

  return (
    <footer className="relative isolate overflow-hidden bg-[#160810] text-[#EDE4D6]">
      {/* Photographic backdrop under a deep gradient */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/brand/hero-showcase-800.webp" alt="" aria-hidden loading="lazy" decoding="async" className="absolute inset-0 -z-20 h-full w-full object-cover opacity-[0.10]" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,#160810_0%,rgba(22,8,16,0.93)_40%,#160810_100%)]" />
      <div aria-hidden className="absolute -top-px inset-x-0 -z-10 h-px bg-gradient-to-r from-transparent via-[#C6A46A]/70 to-transparent" />

      {/* Trust strip */}
      <div className="border-b border-white/10">
        <ul className="mx-auto grid max-w-[1344px] grid-cols-2 gap-6 px-4 py-9 sm:px-6 lg:grid-cols-4 lg:px-8">
          {TRUST.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex items-center gap-3.5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#C6A46A]/30 bg-[#C6A46A]/10 text-[#E3C88F]"><Icon size={20} aria-hidden /></span>
              <span className="text-sm leading-snug"><strong className="block font-semibold text-white">{title}</strong><span className="text-white/55">{text}</span></span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mx-auto grid max-w-[1344px] gap-12 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8">
        {/* Brand + contact */}
        <div className="lg:col-span-4">
          <Link href="/" className="inline-flex items-center gap-3" aria-label={`${site.brand} home`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/brand/logo-badge.webp" alt="" width={52} height={52} className="h-13 w-13 rounded-xl border border-[#C6A46A]/40 object-contain" />
            <span>
              <span className="block font-display text-xl font-bold text-white">{site.brand}</span>
              <span className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#C6A46A]">by {site.manufacturer} · 40+ years</span>
            </span>
          </Link>
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-white/65">{site.tagline}</p>
          <address className="mt-6 space-y-3 text-sm not-italic text-white/70 [&_a]:inline-block [&_a]:py-1">
            <p className="flex items-start gap-3"><MapPin size={16} className="mt-0.5 shrink-0 text-[#C6A46A]" aria-hidden />{site.address.full}</p>
            <p className="flex items-start gap-3"><Phone size={16} className="mt-0.5 shrink-0 text-[#C6A46A]" aria-hidden /><span>{site.phones.map((p, i) => (<span key={p.tel}>{i > 0 && ', '}<a href={`tel:${p.tel}`} className="transition hover:text-white">{p.display}</a></span>))}</span></p>
            <p className="flex items-start gap-3"><Mail size={16} className="mt-0.5 shrink-0 text-[#C6A46A]" aria-hidden /><a href={`mailto:${site.email}`} className="transition hover:text-white">{site.email}</a></p>
            <p className="flex items-start gap-3"><Clock size={16} className="mt-0.5 shrink-0 text-[#C6A46A]" aria-hidden />{site.officeHours}</p>
            <p className="flex items-start gap-3"><FileText size={16} className="mt-0.5 shrink-0 text-[#C6A46A]" aria-hidden />GSTIN: {site.gstin}</p>
          </address>
          {(site.social.instagram || site.social.facebook) && (
            <div className="mt-5 flex gap-2">
              {site.social.instagram && <a href={site.social.instagram} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center rounded-lg border border-white/15 px-4 text-xs font-semibold text-white/80 transition hover:border-[#C6A46A] hover:text-white">Instagram</a>}
              {site.social.facebook && <a href={site.social.facebook} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center rounded-lg border border-white/15 px-4 text-xs font-semibold text-white/80 transition hover:border-[#C6A46A] hover:text-white">Facebook</a>}
            </div>
          )}
        </div>

        {/* Links */}
        <nav aria-label="Footer" className="sm:grid sm:grid-cols-3 sm:gap-8 lg:col-span-5">
          {Object.entries(FOOTER_LINKS).map(([title, links]) => {
            const open = openCol === title;
            return (
              <div key={title} className="border-b border-white/10 sm:border-0">
                <h2>
                  <button type="button" aria-expanded={open} aria-controls={`footer-${title}`} onClick={() => setOpenCol(open ? null : title)} className="flex min-h-12 w-full items-center justify-between text-[11px] font-bold uppercase tracking-[0.16em] text-[#C6A46A] sm:pointer-events-none sm:mb-2 sm:min-h-0 sm:cursor-default">
                    {title}
                    <ChevronDown size={18} aria-hidden className={`transition-transform duration-300 sm:hidden ${open ? 'rotate-180' : ''}`} />
                  </button>
                </h2>
                <div id={`footer-${title}`} className={`grid transition-[grid-template-rows] duration-300 ease-out sm:!grid-rows-[1fr] ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
                  <ul className={`min-h-0 overflow-hidden transition-[visibility] ${open ? 'max-sm:visible' : 'max-sm:invisible max-sm:delay-300'}`}>
                    {links.map((l) => (
                      <li key={l.href}><Link href={l.href} tabIndex={undefined} className="block py-2.5 text-sm text-white/65 transition-colors duration-200 hover:text-white sm:py-1.5">{l.label}</Link></li>
                    ))}
                  </ul>
                </div>
              </div>
            );
          })}
        </nav>

        {/* Newsletter */}
        <div className="lg:col-span-3">
          <h2 className="mb-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#C6A46A]">Stay updated</h2>
          <p className="text-sm leading-relaxed text-white/65">Festive offers, new arrivals and bulk deal alerts, straight to your inbox.</p>
          <form onSubmit={subscribe} noValidate className="mt-4">
            <label htmlFor="newsletter-email" className="sr-only">Email address</label>
            <div className="flex overflow-hidden rounded-xl border border-white/15 bg-white/[0.06] transition focus-within:border-[#C6A46A] focus-within:ring-4 focus-within:ring-[#C6A46A]/15">
              <input id="newsletter-email" type="email" inputMode="email" autoComplete="email" required value={email} onChange={(e) => { setEmail(e.target.value); if (status !== 'idle') setStatus('idle'); }} placeholder="Your email address" className="min-w-0 flex-1 bg-transparent px-4 py-3 text-sm text-white outline-none placeholder:text-white/40" />
              <button type="submit" disabled={status === 'loading'} aria-label="Subscribe" className="inline-flex w-12 shrink-0 items-center justify-center bg-gradient-to-br from-[#C6A46A] to-[#E3C88F] text-[#2D0B13] transition hover:brightness-110 disabled:opacity-70">
                {status === 'loading' ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <ArrowRight size={18} aria-hidden />}
              </button>
            </div>
            <div aria-live="polite" className="min-h-6">
              {status === 'success' && <p className="mt-2 flex items-center gap-1.5 text-xs text-emerald-300"><CheckCircle2 size={14} aria-hidden />{msg}</p>}
              {status === 'error' && <p className="mt-2 flex items-center gap-1.5 text-xs text-rose-300"><AlertCircle size={14} aria-hidden />{msg}</p>}
            </div>
          </form>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-[1344px] flex-col items-center justify-between gap-2 px-4 pb-24 pt-6 text-center text-xs text-white/45 sm:px-6 md:flex-row md:pb-6 md:text-left lg:px-8">
          <p>© {year} {site.brand} · {site.manufacturer}, {site.address.city} · All rights reserved.</p>
          <p>Made in India · 40 years of packaging excellence · <Link href="/admin/login" className="underline underline-offset-4 transition hover:text-white">Staff login</Link></p>
        </div>
      </div>
    </footer>
  );
}
