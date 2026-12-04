'use client';

import { useEffect, useState } from 'react';

/** Client-side pagination for lists that are already loaded: returns the current slice and a setter that stays in range. */
export function usePaged<T>(items: T[], pageSize: number, resetKey: unknown = '') {
  const [page, setPage] = useState(1);
  const last = Math.max(1, Math.ceil(items.length / pageSize));
  const safe = Math.min(page, last);
  useEffect(() => { setPage(1); }, [resetKey]);
  const slice = items.slice((safe - 1) * pageSize, safe * pageSize);
  return { page: safe, setPage, slice, total: items.length, pageSize };
}
