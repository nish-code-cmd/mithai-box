'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Building2, ShieldCheck, Sparkles, Truck } from 'lucide-react';
import { COPY } from '@/lib/constants';

export function PremiumHero() {
  const d = (ms: number) => ({ '--d': `${ms}ms` }) as React.CSSProperties;

  return (
    <section className="premium-hero">
      <div className="premium-hero__texture" aria-hidden="true" />
      <div className="site-container premium-hero__layout">
        <div className="premium-hero__copy">
          <p className="premium-hero__eyebrow hero-in" style={d(50)}>
            <Sparkles size={14} aria-hidden="true" />
            Ajay Packers, Mirzapur <span aria-hidden="true">/</span> Est. 1984
          </p>

          <h1 className="hero-in" style={d(120)}>{COPY.heroHeadline}</h1>

          <p className="premium-hero__lede hero-in" style={d(190)}>
            {COPY.heroSubtext}
          </p>

          <div className="premium-hero__actions hero-in" style={d(270)}>
            <Link href="/products" className="premium-action premium-action--primary">
              {COPY.heroPrimaryBtn}
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
            <Link href="/wholesale" className="premium-action premium-action--secondary">
              {COPY.heroSecondaryBtn}
            </Link>
          </div>

          <div className="premium-hero__trust hero-in" style={d(360)}>
            <span><ShieldCheck size={15} aria-hidden="true" /> Food-safe options</span>
            <span><Building2 size={15} aria-hidden="true" /> Direct manufacturer</span>
            <span><Truck size={15} aria-hidden="true" /> Pan-India dispatch</span>
          </div>
        </div>

        <div className="premium-hero__visual hero-in-right" style={d(160)}>
          <Image
            src="/images/editorial/gift-boxes-table.jpg"
            alt="Premium gift boxes arranged for a festive celebration"
            fill
            priority
            loading="eager"
            sizes="(max-width: 1023px) 100vw, 49vw"
            className="premium-hero__image"
          />
          <div className="premium-hero__image-wash" aria-hidden="true" />
          <div className="premium-hero__stamp">
            <span>Crafted for</span>
            <strong>Every celebration</strong>
          </div>
        </div>
      </div>
    </section>
  );
}
