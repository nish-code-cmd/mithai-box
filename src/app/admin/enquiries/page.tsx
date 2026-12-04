'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Pager from '@/components/admin/Pager';
import { usePaged } from '@/hooks/usePaged';
import { X, Paperclip, Mail, Phone } from 'lucide-react';

const STATUSES = ['new', 'contacted', 'quoted', 'closed'] as const;
const TONE: Record<string, string> = {
  new: 'bg-amber-50 text-amber-700', contacted: 'bg-sky-50 text-sky-700', quoted: 'bg-indigo-50 text-indigo-700', closed: 'bg-stone-100 text-stone-600',
};

export default function AdminEnquiriesPage() {
  const [items, setItems] = useState<any[]>([]);
  const [filter, setFilter] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const paged = usePaged(items, 10, filter);
  const [sel, setSel] = useState<any | null>(null);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch(`/api/admin/enquiries?limit=100${filter !== 'all' ? `&status=${filter}` : ''}`);
      const d = await r.json();
      if (d.success) setItems(d.data.items);
    } finally {
      setLoading(false);
    }
  }, [filter]);
  useEffect(() => { load(); }, [load]);

  async function open(e: any) {
    setSel(e); setNotes(e.admin_notes ?? ''); setError('');
    // Fetch the single record so the private artwork gets a short-lived signed link.
    const r = await fetch(`/api/admin/enquiries/${e.id}`);
    const d = await r.json();
    if (d.success) setSel(d.data);
  }

  async function update(patch: Record<string, unknown>) {
    if (!sel) return;
    setSaving(true); setError('');
    try {
      const r = await fetch(`/api/admin/enquiries/${sel.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(patch) });
      const d = await r.json();
      if (!d.success) throw new Error(d.error || 'Update failed');
      setSel(d.data);
      load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  const isImage = (u?: string | null) => !!u && /\.(png|jpe?g|webp|avif)(\?|$)/i.test(u);

  return (
    <div className="p-4 sm:p-6 lg:p-10 space-y-5 sm:space-y-6 max-w-7xl mx-auto w-full">
      <div>
        <h1 className="font-display text-3xl font-bold text-[#24211F]">Wholesale Enquiries CRM</h1>
        <p className="mt-1 text-xs text-stone-500">Bulk-order requirements and custom branding requests — new → contacted → quoted → closed</p>
      </div>

      <div className="flex flex-wrap gap-2 text-xs">
        {['all', ...STATUSES].map((s) => (
          <button key={s} onClick={() => setFilter(s)} className={`rounded-lg px-3 py-1.5 font-semibold capitalize ${filter === s ? 'bg-[#681C2D] text-white' : 'bg-stone-100 text-stone-700 hover:bg-stone-200'}`}>{s}</button>
        ))}
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#EDE4D6] bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="adm-table w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#EDE4D6] bg-[#FAF7F0] font-semibold text-stone-600">
                <th className="p-4">Date</th><th className="p-4">Contact</th><th className="p-4">Company</th><th className="p-4">Requirement</th><th className="p-4">Status</th><th className="p-4 text-right">Open</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE4D6]">
              {paged.slice.map((e) => (
                <tr key={e.id} className="cursor-pointer transition-colors hover:bg-[#FAF7F0]" onClick={() => open(e)}>
                  <td data-label="Date" className="adm-primary p-4 text-stone-500">{new Date(e.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</td>
                  <td data-label="Contact" className="p-4"><p className="font-bold text-stone-900">{e.name}</p><p className="text-[10px] text-stone-400">{e.phone ? `${e.phone} • ` : ''}{e.email}</p></td>
                  <td data-label="Company" className="p-4 font-medium text-stone-700">{e.company || '—'}</td>
                  <td data-label="Requirement" className="max-w-xs p-4 text-stone-600"><p className="truncate">{[e.box_type, e.quantity ? `${e.quantity} pcs` : null].filter(Boolean).join(' · ') || e.message || '—'}</p>{e.artwork_url && <span className="inline-flex items-center gap-1 text-[10px] text-[#681C2D]"><Paperclip size={10} /> artwork attached</span>}</td>
                  <td data-label="Status" className="p-4"><span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ${TONE[e.status] ?? 'bg-stone-100'}`}>{e.status}</span></td>
                  <td data-label="Open" className="adm-actions p-4 text-right font-semibold text-[#681C2D]">View</td>
                </tr>
              ))}
              {!loading && items.length === 0 && <tr><td colSpan={6} className="p-8 text-center text-stone-400">No enquiries found.</td></tr>}
              {loading && <tr><td colSpan={6} className="p-8 text-center text-stone-400">Loading…</td></tr>}
            </tbody>
          </table>
        </div>
        <Pager page={paged.page} pageSize={10} total={paged.total} onPage={paged.setPage} />
      </div>

      {sel && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50 adm-overlay" role="dialog" aria-modal="true" onClick={() => setSel(null)}>
          <div className="adm-sheet h-full w-full max-w-md space-y-4 overflow-y-auto bg-white p-5 sm:p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between">
              <div>
                <h2 className="font-display text-xl font-bold text-[#24211F]">{sel.name}</h2>
                <p className="text-xs text-stone-500">{sel.company || 'Individual buyer'}</p>
              </div>
              <button onClick={() => setSel(null)} aria-label="Close" className="rounded p-1 text-stone-500 hover:bg-stone-100"><X size={18} /></button>
            </div>
            {error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">{error}</div>}
            <div className="flex flex-wrap gap-3 text-xs">
              <a href={`mailto:${sel.email}`} className="inline-flex items-center gap-1 text-[#681C2D] hover:underline"><Mail size={12} /> {sel.email}</a>
              {sel.phone && <a href={`tel:${sel.phone}`} className="inline-flex items-center gap-1 text-[#681C2D] hover:underline"><Phone size={12} /> {sel.phone}</a>}
            </div>
            {(sel.box_type || sel.quantity) && <p className="rounded-lg bg-[#FAF7F0] p-3 text-xs"><strong>Box:</strong> {sel.box_type || '—'} &nbsp; <strong>Qty:</strong> {sel.quantity ?? '—'}</p>}
            {sel.message && <p className="whitespace-pre-wrap rounded-lg border border-[#EDE4D6] p-3 text-xs text-stone-700">{sel.message}</p>}
            {sel.artwork_download_url && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-stone-700">Buyer artwork</p>
                {isImage(sel.artwork_url) && <img src={sel.artwork_download_url} alt="Buyer artwork" className="max-h-56 w-full rounded-lg border border-[#EDE4D6] bg-stone-50 object-contain" />}
                <a href={sel.artwork_download_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-[#681C2D] hover:underline"><Paperclip size={12} /> Open / download (link expires in 10 min)</a>
              </div>
            )}
            <div>
              <p className="mb-1 text-xs font-semibold text-stone-700">Pipeline status</p>
              <div className="flex flex-wrap gap-2">
                {STATUSES.map((s) => (
                  <button key={s} disabled={saving} onClick={() => update({ status: s })} className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize ${sel.status === s ? 'bg-[#681C2D] text-white' : 'border border-[#EDE4D6] text-stone-700 hover:bg-[#FAF7F0]'}`}>{s}</button>
                ))}
              </div>
            </div>
            <div>
              <label htmlFor="enq-notes" className="mb-1 block text-xs font-semibold text-stone-700">Internal notes / quote details</label>
              <textarea id="enq-notes" rows={5} value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full rounded-lg border border-[#EDE4D6] px-3 py-2 text-xs focus:border-[#B8955A] focus:outline-none focus:ring-2 focus:ring-[#B8955A]/20" />
              <button disabled={saving} onClick={() => update({ admin_notes: notes })} className="mt-2 rounded-lg bg-[#681C2D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#8B2B3F] disabled:opacity-50">{saving ? 'Saving…' : 'Save notes'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
