'use client';

import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { pageWindow, rangeFor } from '@/lib/pagination';

type Props = {
  page: number;
  pageSize: number;
  total: number;
  /** Link mode (server pages): path plus the other query params to keep. */
  basePath?: string;
  params?: Record<string, string | undefined>;
  /** Button mode (client pages). */
  onPage?: (page: number) => void;
};

/** Numbered pagination for admin lists. Renders nothing when everything fits on one page. */
export default function Pager({ page, pageSize, total, basePath, params, onPage }: Props) {
  const last = Math.max(1, Math.ceil(total / pageSize));
  if (total <= pageSize) return null;
  const { from, to } = rangeFor(page, pageSize, total);

  const hrefFor = (p: number) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(params ?? {})) if (v && k !== 'page') q.set(k, v);
    if (p > 1) q.set('page', String(p));
    const s = q.toString();
    return `${basePath ?? ''}${s ? `?${s}` : ''}`;
  };

  const base = 'inline-flex h-9 min-w-9 items-center justify-center rounded-lg border px-2.5 text-xs font-semibold transition-[background-color,color,border-color,transform] duration-150 active:scale-95';
  const idle = 'border-[#EDE4D6] bg-white text-stone-700 hover:border-[#C6A46A] hover:bg-[#FAF7F0]';
  const current = 'border-[#681C2D] bg-[#681C2D] text-white shadow-sm';
  const off = 'pointer-events-none border-[#EDE4D6] bg-white text-stone-300';

  const item = (p: number, label: React.ReactNode, cls: string, aria: string, disabled = false, rel?: string) =>
    onPage ? (
      <button key={aria} type="button" disabled={disabled} aria-label={aria} aria-current={p === page && typeof label === 'number' ? 'page' : undefined} onClick={() => onPage(p)} className={`${base} ${cls}`}>{label}</button>
    ) : disabled ? (
      <span key={aria} aria-disabled="true" className={`${base} ${cls}`}>{label}</span>
    ) : (
      <Link key={aria} href={hrefFor(p)} rel={rel} aria-label={aria} aria-current={p === page && typeof label === 'number' ? 'page' : undefined} className={`${base} ${cls}`}>{label}</Link>
    );

  return (
    <nav aria-label="Pagination" className="flex flex-col items-center justify-between gap-3 border-t border-[#EDE4D6] bg-white px-4 py-3 sm:flex-row">
      <p className="text-xs text-stone-500" aria-live="polite">
        Showing <strong className="text-stone-800">{from}–{to}</strong> of <strong className="text-stone-800">{total}</strong>
      </p>
      <div className="flex flex-wrap items-center justify-center gap-1.5">
        {item(page - 1, <ChevronLeft size={15} aria-hidden />, page > 1 ? idle : off, 'Previous page', page <= 1, 'prev')}
        {pageWindow(page, last).map((n, i) =>
          n === null ? <span key={`gap-${i}`} aria-hidden className="px-1 text-stone-400">…</span> : item(n, n, n === page ? current : idle, `Page ${n}`),
        )}
        {item(page + 1, <ChevronRight size={15} aria-hidden />, page < last ? idle : off, 'Next page', page >= last, 'next')}
      </div>
    </nav>
  );
}
