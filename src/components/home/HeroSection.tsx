'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play, ShieldCheck, Factory, Truck, Sparkles } from 'lucide-react';
import { COPY } from '@/lib/constants';
import { CountUp } from './CountUp';

type Slide = {
  key: string;
  image: string;
  position: string;
  eyebrow: string;
  title: React.ReactNode;
  text: string;
  cta: { label: string; href: string };
  alt: string;
};

const SLIDES: Slide[] = [
  {
    key: 'signature',
    image: '/images/slides/signature.webp',
    position: '70% 50%',
    eyebrow: '40 Years of Packaging Craftsmanship',
    title: <>Every Sweet Deserves a <span className="hero-shine-text bg-[linear-gradient(110deg,#FAF7EF_10%,#E3C88F_35%,#C6A46A_55%,#FAF7EF_80%)] bg-clip-text text-transparent">Beautiful Beginning.</span></>,
    text: `${COPY.heroSubtext} Handcrafted rigid mithai boxes, dry fruit hampers and custom branded packaging, directly from Ajay Packers, Mirzapur.`,
    cta: { label: COPY.heroPrimaryBtn, href: '/products' },
    alt: 'Burgundy rigid mithai box with gold foil, cavity tray, gift bag and brass bowl by Mithai Box Wala',
  },
  {
    key: 'festive',
    image: '/images/slides/festive.webp',
    position: '50% 50%',
    eyebrow: 'Festive & Wedding Season',
    title: <>Hampers and boxes that make every <span className="text-[#E3C88F]">celebration</span> memorable.</>,
    text: 'Gift hampers, wedding boxes and festive sweet packaging in rich finishes, ready for Diwali, weddings and every occasion in between.',
    cta: { label: 'Shop Gift Hampers', href: '/categories/gift-hampers' },
    alt: 'Gift boxes with ribbons arranged around a white wooden table',
  },
  {
    key: 'corporate',
    image: '/images/slides/corporate.webp',
    position: '75% 50%',
    eyebrow: 'Corporate Gifting',
    title: <>Impress clients with gifts that carry <span className="text-[#E3C88F]">your brand.</span></>,
    text: 'Executive gift boxes with your logo, custom inserts and bulk dispatch across India, so your gesture arrives looking exactly right.',
    cta: { label: 'Explore Corporate Gifting', href: '/corporate-gifting' },
    alt: 'Kraft gift box tied with a blue satin ribbon on a dark slate surface',
  },
  {
    key: 'custom',
    image: '/images/slides/custom.webp',
    position: '70% 50%',
    eyebrow: 'Custom Packaging',
    title: <>Your design, <span className="text-[#E3C88F]">our workmanship.</span></>,
    text: 'Die-cut dimensions, hot-foil logos and tailor-made inserts, made at our Mirzapur factory with food-grade materials.',
    cta: { label: 'Start Custom Packaging', href: '/custom-packaging' },
    alt: 'Lilac gift box wrapped with sheer pink ribbon and curled red ribbon',
  },
];

const STATS = [
  { to: 40, suffix: '+', label: 'Years of craft' },
  { to: 40, suffix: '+', label: 'Box designs' },
  { to: 500, suffix: '+', label: 'Min. bulk order' },
  { to: 100, suffix: '%', label: 'Food-safe materials' },
];

const INTERVAL_MS = 7000;

export function HeroSection() {
  const [index, setIndex] = useState(0);
  const [hovering, setHovering] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [hidden, setHidden] = useState(false);
  const touchX = useRef<number | null>(null);
  const total = SLIDES.length;

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener('change', onChange);
    const onVis = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => { mq.removeEventListener('change', onChange); document.removeEventListener('visibilitychange', onVis); };
  }, []);

  const go = useCallback((i: number) => setIndex(((i % total) + total) % total), [total]);
  const next = useCallback(() => go(index + 1), [go, index]);
  const prev = useCallback(() => go(index - 1), [go, index]);

  const playing = !reduced && !userPaused;
  const running = playing && !hovering && !hidden;

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); next(); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
  };
  const onPointerDown = (e: React.PointerEvent) => { if (e.pointerType !== 'mouse') touchX.current = e.clientX; };
  const onPointerUp = (e: React.PointerEvent) => {
    if (touchX.current === null) return;
    const dx = e.clientX - touchX.current; touchX.current = null;
    if (Math.abs(dx) > 50) (dx < 0 ? next : prev)();
  };

  return (
    <section className="relative isolate overflow-hidden bg-[#1B0A10] text-white" aria-roledescription="carousel" aria-label="Featured collections">
      <div
        className="relative min-h-[600px] h-[clamp(600px,86vh,780px)]"
        onMouseEnter={() => setHovering(true)}
        onMouseLeave={() => setHovering(false)}
        onFocus={() => setHovering(true)}
        onBlur={() => setHovering(false)}
        onKeyDown={onKey}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
      >
        {SLIDES.map((s, i) => {
          const active = i === index;
          return (
            <div
              key={s.key}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${total}`}
              aria-hidden={!active}
              inert={!active}
              data-active={active}
              className="hero-slide absolute inset-0 transition-opacity duration-[900ms] ease-out data-[active=false]:opacity-0 data-[active=true]:opacity-100"
            >
              {/* Background image with slow zoom */}
              <div className="absolute inset-0 overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={s.image}
                  alt={s.alt}
                  width={1920}
                  height={1000}
                  loading={i === 0 ? 'eager' : 'lazy'}
                  fetchPriority={i === 0 ? 'high' : 'auto'}
                  decoding="async"
                  style={{ objectPosition: s.position }}
                  className="hero-kenburns h-full w-full object-cover"
                />
              </div>
              {/* Gradients for legibility */}
              <div aria-hidden className="absolute inset-0 bg-[linear-gradient(90deg,rgba(27,10,16,0.94)_0%,rgba(45,11,19,0.82)_38%,rgba(45,11,19,0.30)_70%,rgba(27,10,16,0.15)_100%)]" />
              <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#1B0A10]/80 via-transparent to-[#1B0A10]/40" />
              <div aria-hidden className="absolute inset-0 opacity-[0.06] [background-image:radial-gradient(#C6A46A_1px,transparent_1px)] [background-size:28px_28px]" />

              <div className="relative mx-auto flex h-full max-w-[1344px] items-center px-4 pb-24 pt-10 sm:px-6 lg:px-8">
                <div className="max-w-2xl">
                  <p className="hero-item inline-flex items-center gap-2 rounded-full border border-[#C6A46A]/35 bg-[#C6A46A]/15 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-[#E3C88F] backdrop-blur" style={{ ['--d' as string]: '80ms' }}>
                    <Sparkles size={13} aria-hidden /> {s.eyebrow}
                  </p>
                  {i === 0 ? (
                    <h1 className="hero-item mt-6 font-display text-[clamp(2.3rem,5.4vw,4.2rem)] font-bold leading-[1.06] tracking-tight text-[#FAF7EF]" style={{ ['--d' as string]: '180ms' }}>{s.title}</h1>
                  ) : (
                    <h2 className="hero-item mt-6 font-display text-[clamp(2.1rem,4.8vw,3.8rem)] font-bold leading-[1.08] tracking-tight text-[#FAF7EF]" style={{ ['--d' as string]: '180ms' }}>{s.title}</h2>
                  )}
                  <p className="hero-item mt-5 max-w-xl text-base leading-relaxed text-[#FAF7EF]/85 sm:text-lg" style={{ ['--d' as string]: '300ms' }}>{s.text}</p>
                  <div className="hero-item mt-8 flex flex-wrap items-center gap-3 sm:gap-4" style={{ ['--d' as string]: '420ms' }}>
                    <Link href={s.cta.href} className="group inline-flex h-13 items-center gap-2 rounded-xl bg-gradient-to-br from-[#C6A46A] to-[#E3C88F] px-7 text-[15px] font-bold text-[#2D0B13] shadow-[0_10px_30px_rgba(198,164,106,0.35)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_16px_40px_rgba(198,164,106,0.5)]">
                      {s.cta.label}
                      <ArrowRight size={17} aria-hidden className="transition-transform duration-300 group-hover:translate-x-1" />
                    </Link>
                    <Link href="/wholesale" className="inline-flex h-13 items-center rounded-xl border border-white/30 bg-white/[0.08] px-6 text-[15px] font-semibold text-[#FAF7EF] backdrop-blur transition duration-300 hover:border-[#C6A46A]/70 hover:bg-white/[0.15]">
                      {COPY.heroSecondaryBtn}
                    </Link>
                  </div>
                  {i === 0 && (
                    <ul className="hero-item mt-9 hidden max-w-xl grid-cols-3 gap-3 border-t border-white/10 pt-6 sm:grid" style={{ ['--d' as string]: '540ms' }}>
                      {[{ icon: Factory, label: 'Direct Manufacturer' }, { icon: ShieldCheck, label: 'Food-Grade Certified' }, { icon: Truck, label: 'Pan-India Dispatch' }].map(({ icon: Icon, label }) => (
                        <li key={label} className="flex items-center gap-2 text-[13px] font-medium text-white/85"><Icon size={16} className="shrink-0 text-[#E3C88F]" aria-hidden />{label}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {/* Controls */}
        <div className="absolute inset-x-0 bottom-0 z-10">
          <div className="mx-auto flex max-w-[1344px] items-center gap-4 px-4 pb-6 max-md:pb-[calc(4.25rem+env(safe-area-inset-bottom))] sm:px-6 lg:px-8">
            <div className="flex items-center gap-2" role="group" aria-label="Slide controls">
              <button type="button" onClick={prev} aria-label="Previous slide" className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-black/25 text-white backdrop-blur transition hover:border-[#C6A46A] hover:bg-black/40"><ChevronLeft size={18} aria-hidden /></button>
              <button type="button" onClick={next} aria-label="Next slide" className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-black/25 text-white backdrop-blur transition hover:border-[#C6A46A] hover:bg-black/40"><ChevronRight size={18} aria-hidden /></button>
              {!reduced && (
                <button type="button" onClick={() => setUserPaused((p) => !p)} aria-label={userPaused ? 'Play slideshow' : 'Pause slideshow'} className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-black/25 text-white backdrop-blur transition hover:border-[#C6A46A] hover:bg-black/40">
                  {userPaused ? <Play size={15} aria-hidden /> : <Pause size={15} aria-hidden />}
                </button>
              )}
            </div>
            <div className="flex flex-1 items-center gap-2 sm:max-w-md">
              {SLIDES.map((s, i) => (
                <button key={s.key} type="button" onClick={() => go(i)} aria-label={`Go to slide ${i + 1}`} aria-current={i === index} className="group relative h-8 flex-1 outline-offset-2">
                  <span className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 overflow-hidden rounded-full bg-white/25 transition-all group-hover:h-[5px]">
                    <span
                      key={`${i === index}-${index}`}
                      onAnimationEnd={i === index && playing ? next : undefined}
                      className={`block h-full origin-left rounded-full bg-[#E3C88F] ${i < index ? 'scale-x-100' : i > index ? 'scale-x-0' : playing ? 'hero-progress' : 'scale-x-100'}`}
                      style={i === index && playing ? { animationDuration: `${INTERVAL_MS}ms`, animationPlayState: running ? 'running' : 'paused' } : undefined}
                    />
                  </span>
                </button>
              ))}
            </div>
            <p aria-hidden className="ml-auto hidden font-display text-sm tracking-widest text-white/70 sm:block"><span className="text-lg text-[#E3C88F]">{String(index + 1).padStart(2, '0')}</span> / {String(total).padStart(2, '0')}</p>
          </div>
        </div>
        <div className="sr-only" aria-live={playing ? 'off' : 'polite'}>Slide {index + 1} of {total}</div>
      </div>

      {/* Stats */}
      <div className="relative bg-[#2D0B13]">
        <div className="mx-auto max-w-[1344px] px-4 sm:px-6 lg:px-8">
          <dl className="grid grid-cols-2 divide-x divide-white/10 sm:grid-cols-4">
            {STATS.map((s) => (
              <div key={s.label} className="px-4 py-6 text-center">
                <dt className="sr-only">{s.label}</dt>
                <dd className="font-display text-3xl font-bold text-[#E3C88F] sm:text-4xl"><CountUp to={s.to} suffix={s.suffix} /></dd>
                <p aria-hidden className="mt-1 text-[11px] font-medium uppercase tracking-wider text-white/60">{s.label}</p>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
