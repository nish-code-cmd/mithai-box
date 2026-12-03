'use client';

import { useState } from 'react';
import Link from 'next/link';
import { X, Truck, Package, Factory, Sparkles, BadgeCheck } from 'lucide-react';

const MESSAGES = [
  { icon: Truck, text: 'Free shipping on orders above ₹15,000' },
  { icon: Package, text: 'Bulk orders welcome — request a quote' },
  { icon: Factory, text: 'Direct factory pricing from Ajay Packers, Mirzapur' },
  { icon: Sparkles, text: 'Festive & wedding packaging — customise your design' },
  { icon: BadgeCheck, text: 'GSTIN registered · pan-India dispatch' },
];

export function AnnouncementBar() {
  const [visible, setVisible] = useState(true);
  const [paused, setPaused] = useState(false);
  if (!visible) return null;

  const row = (hidden: boolean) => (
    <ul className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {MESSAGES.map(({ icon: Icon, text }) => (
        <li key={text} className="flex items-center gap-2 whitespace-nowrap px-6 text-xs font-medium text-[#FAF7EF]">
          <Icon size={14} className="text-[#C6A46A]" aria-hidden />
          {text}
          <span aria-hidden className="ml-6 text-[8px] text-[#C6A46A]/60">◆</span>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="relative flex h-9 items-center overflow-hidden border-b border-[#C6A46A]/30 bg-gradient-to-r from-[#4A1020] via-[#681B2D] to-[#4A1020] sm:h-10" role="region" aria-label="Announcements">
      <Link href="/wholesale" className="z-10 hidden shrink-0 items-center border-r border-[#C6A46A]/30 bg-[#4A1020] px-4 text-[11px] font-bold uppercase tracking-[0.12em] text-[#C6A46A] hover:text-[#E3C88F] md:flex">
        Bulk quote →
      </Link>
      <div
        className="relative min-w-0 flex-1 overflow-hidden [mask-image:linear-gradient(to_right,transparent,#000_32px,#000_calc(100%-32px),transparent)]"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
      >
        <div className={`flex w-max animate-[marquee_40s_linear_infinite] motion-reduce:animate-none ${paused ? '[animation-play-state:paused]' : ''}`}>
          {row(false)}
          {row(true)}
        </div>
      </div>
      <button type="button" onClick={() => setVisible(false)} aria-label="Dismiss announcements" className="z-10 mx-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-[#FAF7EF]/70 transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-[#C6A46A]">
        <X size={16} aria-hidden />
      </button>
    </div>
  );
}
