'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowUp } from 'lucide-react';

/** Thin gold reading-progress bar plus a back-to-top button. Passive scroll listener, rAF-throttled, no layout work. */
export function ScrollEffects() {
  const bar = useRef<HTMLDivElement>(null);
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, window.scrollY / max) : 0;
      if (bar.current) bar.current.style.transform = `scaleX(${p})`;
      setShowTop(window.scrollY > 700);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); if (raf) cancelAnimationFrame(raf); };
  }, []);

  return (
    <>
      <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-[3px]">
        <div ref={bar} className="h-full origin-left scale-x-0 bg-gradient-to-r from-[#681B2D] via-[#C6A46A] to-[#E3C88F]" />
      </div>
      <button
        type="button"
        aria-label="Back to top"
        onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })}
        className={`fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] right-4 z-40 md:bottom-5 md:right-5 inline-flex h-12 w-12 items-center justify-center rounded-full border border-[#C6A46A]/50 bg-[#681B2D] text-white shadow-[0_10px_30px_rgba(36,32,31,0.35)] transition-all duration-300 hover:-translate-y-1 hover:bg-[#4A1020] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C6A46A] ${showTop ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-3 opacity-0'}`}
      >
        <ArrowUp size={20} aria-hidden />
      </button>
    </>
  );
}
