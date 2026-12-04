'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Pager from '@/components/admin/Pager';
import { usePaged } from '@/hooks/usePaged';
import { Plus, X, Pencil } from 'lucide-react';

type Coupon = {
  id: string; code: string; type: 'percent' | 'flat'; value: number; min_order: number; max_discount: number | null;
  usage_limit: number | null; used_count: number; expires_at: string | null; is_active: boolean; description: string | null;
};

const EMPTY = { code: '', type: 'percent' as 'percent' | 'flat', value: '', min_order: '0', max_discount: '', usage_limit: '', expires_at: '', description: '', is_active: true };

export default function AdminCouponsPage() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const paged = usePaged(coupons, 10);
  const [editing, setEditing] = useState<Coupon | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ ...EMPTY });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const r = await fetch('/api/admin/coupons');
      const d = await r.json();
      if (d.success) setCoupons(d.data);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  function openNew() { setEditing(null); setForm({ ...EMPTY }); setError(''); setOpen(true); }
  function openEdit(c: Coupon) {
    setEditing(c);
    setForm({
      code: c.code, type: c.type, value: String(c.value), min_order: String(c.min_order ?? 0),
      max_discount: c.max_discount == null ? '' : String(c.max_discount), usage_limit: c.usage_limit == null ? '' : String(c.usage_limit),
      expires_at: c.expires_at ? c.expires_at.slice(0, 10) : '', description: c.description ?? '', is_active: c.is_active,
    });
    setError(''); setOpen(true);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true); setError('');
    try {
      const r = await fetch(editing ? `/api/admin/coupons/${editing.id}` : '/api/admin/coupons', {
        method: editing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const d = await r.json();
      if (!d.success) throw new Error(d.error || 'Failed to save coupon');
      setOpen(false);
      await load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function toggle(c: Coupon) {
    await fetch(`/api/admin/coupons/${c.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ is_active: !c.is_active }) });
    load();
  }

  const input = 'w-full rounded-lg border border-[#EDE4D6] bg-white px-3 py-2 text-xs focus:border-[#B8955A] focus:outline-none focus:ring-2 focus:ring-[#B8955A]/20';

  return (
    <div className="p-4 sm:p-6 lg:p-10 space-y-5 sm:space-y-6 max-w-7xl mx-auto w-full">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#24211F]">Coupons &amp; Promotions</h1>
          <p className="mt-1 text-xs text-stone-500">Percentage and flat discount codes for checkout</p>
        </div>
        <button onClick={openNew} className="inline-flex items-center gap-1.5 rounded-lg bg-[#681C2D] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#8B2B3F]">
          <Plus size={14} /> New coupon
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#EDE4D6] bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="adm-table w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#EDE4D6] bg-[#FAF7F0] font-semibold text-stone-600">
                <th className="p-4">Code</th><th className="p-4">Discount</th><th className="p-4">Min. order</th><th className="p-4">Used</th><th className="p-4">Expires</th><th className="p-4">Status</th><th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE4D6]">
              {paged.slice.map((c) => (
                <tr key={c.id} className="transition-colors hover:bg-[#FAF7F0]">
                  <td data-label="Code" className="adm-primary p-4 font-mono font-bold text-[#681C2D]">{c.code}{c.description && <div className="font-sans text-[10px] font-normal text-stone-400">{c.description}</div>}</td>
                  <td data-label="Discount" className="p-4 font-bold text-stone-900">
                    {c.type === 'percent' ? `${c.value}%` : `₹${c.value}`}
                    {c.type === 'percent' && c.max_discount ? <span className="ml-1 text-[10px] font-normal text-stone-400">(max ₹{c.max_discount})</span> : null}
                  </td>
                  <td data-label="Min. order" className="p-4 text-stone-600">{c.min_order ? `₹${c.min_order}` : 'None'}</td>
                  <td data-label="Used" className="p-4 font-semibold text-stone-700">{c.used_count ?? 0}{c.usage_limit ? ` / ${c.usage_limit}` : ''}</td>
                  <td data-label="Expires" className="p-4 text-stone-600">{c.expires_at ? new Date(c.expires_at).toLocaleDateString('en-IN') : 'Never'}</td>
                  <td data-label="Status" className="p-4">
                    <button onClick={() => toggle(c)} className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${c.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-stone-100 text-stone-500'}`}>
                      {c.is_active ? 'Active' : 'Inactive'}
                    </button>
                  </td>
                  <td data-label="Actions" className="adm-actions p-4 text-right"><button onClick={() => openEdit(c)} className="inline-flex items-center gap-1 font-semibold text-[#681C2D] hover:underline"><Pencil size={12} /> Edit</button></td>
                </tr>
              ))}
              {!loading && coupons.length === 0 && <tr><td colSpan={7} className="p-8 text-center text-stone-400">No coupons yet. Create your first discount code.</td></tr>}
              {loading && <tr><td colSpan={7} className="p-8 text-center text-stone-400">Loading…</td></tr>}
            </tbody>
          </table>
        </div>
        <Pager page={paged.page} pageSize={10} total={paged.total} onPage={paged.setPage} />
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 adm-overlay" role="dialog" aria-modal="true">
          <form onSubmit={save} className="adm-pop max-h-[90dvh] w-full max-w-lg space-y-4 overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-[#24211F]">{editing ? 'Edit coupon' : 'New coupon'}</h2>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="rounded p-1 text-stone-500 hover:bg-stone-100"><X size={18} /></button>
            </div>
            {error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">{error}</div>}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <label className="col-span-2">Code<input required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} className={`${input} mt-1 font-mono`} placeholder="DIWALI10" /></label>
              <label>Type
                <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as 'percent' | 'flat' })} className={`${input} mt-1`}>
                  <option value="percent">Percentage (%)</option><option value="flat">Flat amount (₹)</option>
                </select>
              </label>
              <label>Value<input required type="number" min="0" step="0.01" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} className={`${input} mt-1`} /></label>
              <label>Minimum order (₹)<input type="number" min="0" value={form.min_order} onChange={(e) => setForm({ ...form, min_order: e.target.value })} className={`${input} mt-1`} /></label>
              <label>Max discount (₹)<input type="number" min="0" value={form.max_discount} onChange={(e) => setForm({ ...form, max_discount: e.target.value })} className={`${input} mt-1`} placeholder="No cap" disabled={form.type === 'flat'} /></label>
              <label>Usage limit<input type="number" min="1" value={form.usage_limit} onChange={(e) => setForm({ ...form, usage_limit: e.target.value })} className={`${input} mt-1`} placeholder="Unlimited" /></label>
              <label>Expires on<input type="date" value={form.expires_at} onChange={(e) => setForm({ ...form, expires_at: e.target.value })} className={`${input} mt-1`} /></label>
              <label className="col-span-2">Description<input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={`${input} mt-1`} placeholder="Shown only to admins" /></label>
              <label className="col-span-2 flex items-center gap-2"><input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} /> Active</label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setOpen(false)} className="rounded-lg border border-[#EDE4D6] px-4 py-2 text-xs font-semibold text-stone-700 hover:bg-[#FAF7F0]">Cancel</button>
              <button type="submit" disabled={saving} className="rounded-lg bg-[#681C2D] px-5 py-2 text-xs font-semibold text-white hover:bg-[#8B2B3F] disabled:opacity-60">{saving ? 'Saving…' : 'Save coupon'}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
