'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Copy, Edit, Eye, EyeOff, Loader2, Store } from 'lucide-react';

/** Per-row controls on the product list: publish/hide, duplicate, edit, view on the live store. */
export default function ProductRowActions({ id, slug, active }: { id: string; slug: string; active: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState<'toggle' | 'copy' | null>(null);
  const [err, setErr] = useState('');
  const btn = 'inline-flex h-9 w-9 items-center justify-center rounded-lg text-stone-500 transition hover:bg-[#FAF7F0] hover:text-[#681C2D] disabled:opacity-50';

  async function toggle() {
    setBusy('toggle'); setErr('');
    try {
      const r = await fetch(`/api/admin/products/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ is_active: !active }) });
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Could not update');
      router.refresh();
    } catch (e) { setErr((e as Error).message); } finally { setBusy(null); }
  }
  async function duplicate() {
    setBusy('copy'); setErr('');
    try {
      const r = await fetch(`/api/admin/products/${id}/duplicate`, { method: 'POST' });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || 'Could not duplicate');
      router.push(`/admin/products/${d.product.id}/edit`);
    } catch (e) { setErr((e as Error).message); setBusy(null); }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex items-center justify-end gap-0.5">
        <button type="button" onClick={toggle} disabled={busy !== null} className={btn} title={active ? 'Hide from store (make draft)' : 'Publish to store'} aria-label={active ? 'Hide from store' : 'Publish to store'}>
          {busy === 'toggle' ? <Loader2 size={15} className="animate-spin" /> : active ? <Eye size={15} /> : <EyeOff size={15} />}
        </button>
        <button type="button" onClick={duplicate} disabled={busy !== null} className={btn} title="Duplicate as draft" aria-label="Duplicate product">
          {busy === 'copy' ? <Loader2 size={15} className="animate-spin" /> : <Copy size={15} />}
        </button>
        {active && <Link href={`/products/${slug}`} target="_blank" className={btn} title="View on store" aria-label="View on store"><Store size={15} /></Link>}
        <Link href={`/admin/products/${id}/edit`} className={btn} title="Edit product" aria-label="Edit product"><Edit size={15} /></Link>
      </div>
      {err && <p role="alert" className="text-[10px] font-semibold text-rose-700">{err}</p>}
    </div>
  );
}
