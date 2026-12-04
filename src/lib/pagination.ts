/** Shared helpers for numbered pagination (storefront and admin). */

export function parsePage(value: string | string[] | undefined): number {
  const n = Number.parseInt(Array.isArray(value) ? value[0] : value ?? '', 10);
  return Number.isFinite(n) && n >= 1 ? Math.min(n, 100000) : 1;
}

export function totalPagesFor(total: number, pageSize: number): number {
  return Math.max(1, Math.ceil(total / pageSize));
}

/** Page numbers to render, with `null` marking a gap ("…"): always first, last and the neighbours of the current page. */
export function pageWindow(current: number, last: number): (number | null)[] {
  const keep = new Set([1, last, current - 1, current, current + 1]);
  const nums = [...keep].filter((n) => n >= 1 && n <= last).sort((a, b) => a - b);
  const out: (number | null)[] = [];
  nums.forEach((n, i) => { if (i > 0 && n - nums[i - 1] > 1) out.push(null); out.push(n); });
  return out;
}

/** Row range for the "Showing 11–20 of 46" caption. */
export function rangeFor(page: number, pageSize: number, total: number): { from: number; to: number } {
  if (total === 0) return { from: 0, to: 0 };
  return { from: (page - 1) * pageSize + 1, to: Math.min(page * pageSize, total) };
}
