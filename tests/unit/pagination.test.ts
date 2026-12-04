import { describe, it, expect } from 'vitest';
import { pageWindow, parsePage, rangeFor, totalPagesFor } from '@/lib/pagination';

describe('pagination helpers', () => {
  it('parses page numbers defensively', () => {
    expect(parsePage(undefined)).toBe(1);
    expect(parsePage('3')).toBe(3);
    expect(parsePage('0')).toBe(1);
    expect(parsePage('-4')).toBe(1);
    expect(parsePage('abc')).toBe(1);
    expect(parsePage(['2', '9'])).toBe(2);
    expect(parsePage('999999999')).toBe(100000);
  });
  it('computes total pages and visible range', () => {
    expect(totalPagesFor(0, 10)).toBe(1);
    expect(totalPagesFor(10, 10)).toBe(1);
    expect(totalPagesFor(11, 10)).toBe(2);
    expect(rangeFor(1, 10, 0)).toEqual({ from: 0, to: 0 });
    expect(rangeFor(2, 10, 16)).toEqual({ from: 11, to: 16 });
  });
  it('builds a window with gaps', () => {
    expect(pageWindow(1, 3)).toEqual([1, 2, 3]);
    expect(pageWindow(1, 10)).toEqual([1, 2, null, 10]);
    expect(pageWindow(5, 10)).toEqual([1, null, 4, 5, 6, null, 10]);
    expect(pageWindow(10, 10)).toEqual([1, null, 9, 10]);
  });
});
