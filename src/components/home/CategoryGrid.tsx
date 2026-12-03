'use client';

import React from 'react';
import Link from 'next/link';
import Reveal from '@/components/ui/Reveal';
import { ArrowUpRight } from 'lucide-react';

interface CategoryGridProps {
  categories: readonly { name: string; slug: string; emoji?: string }[];
}

/**
 * Image-led category tiles. Photos live in /public/images/categories/<slug>.webp:
 * replace any file with your own photograph (4:5 portrait, about 720x900) and the tile updates automatically.
 */
export function CategoryGrid({ categories }: CategoryGridProps) {
  const last = categories.length - 1;
  return (
    <div className="grid auto-rows-[230px] grid-cols-2 gap-3 sm:auto-rows-[270px] sm:gap-4 md:grid-cols-3 lg:auto-rows-[285px] lg:grid-cols-4">
      {categories.map((cat, i) => {
        const featured = i === 0;
        const wide = i === last && categories.length % 4 === 3;
        return (
          <Reveal key={cat.slug} delay={Math.min(i, 8) * 45} className={`${featured ? 'lg:col-span-2 lg:row-span-2' : ''} ${wide ? 'lg:col-span-2' : ''}`}>
            <Link
              href={`/categories/${cat.slug}`}
              aria-label={`Browse ${cat.name}`}
              className="group relative block h-full overflow-hidden rounded-2xl bg-[#2D0B13] shadow-[0_6px_20px_rgba(36,32,31,0.12)] ring-1 ring-[#EDE4D6] transition-[box-shadow,transform] duration-500 hover:-translate-y-1 hover:shadow-[0_20px_44px_rgba(104,27,45,0.28)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#681B2D]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/images/categories/${cat.slug}.webp`}
                alt=""
                width={720}
                height={900}
                loading="lazy"
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-[900ms] ease-out group-hover:scale-[1.08]"
              />
              <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#1B0A10]/90 via-[#2D0B13]/25 to-transparent transition-opacity duration-500 group-hover:from-[#2D0B13]/95" />
              <div aria-hidden className="absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/0 transition-all duration-500 group-hover:ring-[#C6A46A]/60" />

              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 sm:p-5">
                <div className="min-w-0">
                  <span className="mb-1.5 block h-[2px] w-8 origin-left bg-[#C6A46A] transition-all duration-500 group-hover:w-14" />
                  <h3 className={`font-display font-semibold leading-tight text-white ${featured ? 'text-2xl sm:text-3xl' : 'text-lg sm:text-xl'}`}>{cat.name}</h3>
                  {featured && <p className="mt-1 hidden text-sm text-white/75 sm:block">Rigid, window and magnetic boxes for premium sweets.</p>}
                </div>
                <span className="mb-0.5 flex h-9 w-9 shrink-0 translate-y-1 items-center justify-center rounded-full bg-white/15 text-white opacity-0 backdrop-blur transition-all duration-300 group-hover:translate-y-0 group-hover:bg-[#C6A46A] group-hover:text-[#2D0B13] group-hover:opacity-100 group-focus-visible:opacity-100 max-sm:opacity-100">
                  <ArrowUpRight size={17} aria-hidden />
                </span>
              </div>
            </Link>
          </Reveal>
        );
      })}
    </div>
  );
}
