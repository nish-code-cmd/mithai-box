'use client';

import React, { useEffect, useRef } from 'react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';

interface Props { images: { url: string; altText?: string }[]; index: number; onIndex: (i: number) => void; onClose: () => void; }

/** Full-screen image viewer: Esc closes, arrow keys navigate, focus is trapped on the close button, body scroll locked. */
export function ImageLightbox({ images, index, onIndex, onClose }: Props) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const n = images.length;
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight' && n > 1) onIndex((index + 1) % n);
      else if (e.key === 'ArrowLeft' && n > 1) onIndex((index - 1 + n) % n);
      else if (e.key === 'Tab') { e.preventDefault(); closeRef.current?.focus(); }
    };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [index, n, onClose, onIndex]);

  const img = images[index];
  return (
    <div role="dialog" aria-modal="true" aria-label="Product image viewer" className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 animate-[fadeIn_.2s_ease-out]" onClick={onClose}>
      <button ref={closeRef} onClick={onClose} aria-label="Close image viewer" className="absolute right-4 top-4 rounded-full bg-white/10 p-2.5 text-white transition hover:bg-white/20"><X size={22} /></button>
      {n > 1 && (
        <>
          <button onClick={(e) => { e.stopPropagation(); onIndex((index - 1 + n) % n); }} aria-label="Previous image" className="absolute left-3 rounded-full bg-white/10 p-3 text-white transition hover:bg-white/20 sm:left-6"><ChevronLeft size={24} /></button>
          <button onClick={(e) => { e.stopPropagation(); onIndex((index + 1) % n); }} aria-label="Next image" className="absolute right-3 rounded-full bg-white/10 p-3 text-white transition hover:bg-white/20 sm:right-6"><ChevronRight size={24} /></button>
        </>
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={img.url} alt={img.altText || 'Product image'} onClick={(e) => e.stopPropagation()} className="max-h-[88vh] max-w-[92vw] select-none rounded-lg object-contain" />
      {n > 1 && <p className="absolute bottom-4 text-xs text-white/70" aria-live="polite">{index + 1} / {n}</p>}
    </div>
  );
}
