import React from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

export function LegalPage({ title, updated, intro, sections }: {
  title: string; updated: string; intro: string; sections: { heading: string; body: React.ReactNode }[];
}) {
  return (
    <div className="bg-[#FAF7F0] py-12 md:py-16">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-xs text-stone-500">
          <Link href="/" className="hover:text-[#681C2D]">Home</Link><ChevronRight size={12} aria-hidden /><span className="text-[#24211F]">{title}</span>
        </nav>
        <h1 className="font-display text-3xl font-bold text-[#681C2D] sm:text-4xl">{title}</h1>
        <p className="mt-1 text-xs text-stone-500">Last updated: {updated}</p>
        <p className="mt-6 text-sm leading-relaxed text-stone-700">{intro}</p>
        <div className="mt-8 space-y-8">
          {sections.map((s) => (
            <section key={s.heading}>
              <h2 className="font-display text-xl font-bold text-[#24211F]">{s.heading}</h2>
              <div className="mt-2 space-y-2 text-sm leading-relaxed text-stone-700">{s.body}</div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
