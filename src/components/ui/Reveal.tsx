'use client';

import React, { useEffect, useRef } from 'react';

type Direction = 'up' | 'left' | 'right' | 'none';

interface RevealProps extends React.HTMLAttributes<HTMLElement> {
  as?: 'div' | 'section' | 'li' | 'article' | 'span';
  /** Stagger delay in ms. */
  delay?: number;
  direction?: Direction;
}

/**
 * Scroll-reveal on the GPU (opacity + transform only). Content is fully visible in the server HTML and
 * with JS disabled; only elements that start below the fold are hidden after hydration and revealed once
 * by an IntersectionObserver. Honors prefers-reduced-motion by never hiding anything.
 */
export default function Reveal({ as = 'div', delay = 0, direction = 'up', className = '', style, children, ...rest }: RevealProps) {
  const ref = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
    // Already on screen at load: leave it visible (no flash, no layout shift).
    if (el.getBoundingClientRect().top < window.innerHeight * 0.92) return;

    el.dataset.reveal = 'pending';
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          // Two frames so the browser commits the hidden state before transitioning to visible.
          requestAnimationFrame(() => requestAnimationFrame(() => { el.dataset.reveal = 'in'; }));
          io.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const Tag = as as React.ElementType;
  return (
    <Tag
      ref={ref}
      className={`reveal reveal--${direction} ${className}`.trim()}
      style={{ ...style, ['--reveal-delay' as string]: `${delay}ms` }}
      {...rest}
    >
      {children}
    </Tag>
  );
}
