'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Pager from '@/components/admin/Pager';
import { usePaged } from '@/hooks/usePaged';
import Link from 'next/link';
import { Plus, Edit2, Trash2, Eye, EyeOff, X, Store } from 'lucide-react';
import ImageUploader from '@/components/admin/ImageUploader';

type Category = { id: string; name: string; slug: string; description: string | null; image_url: string | null; sort_order: number; is_active: boolean; product_count: number };
const EMPTY = { name: '', slug: '', description: '', sort_order: '0', is_active: true, images: [] as string[] };
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');

export default function AdminCategoriesPage() {
  const [cats, setCats] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const paged = usePaged(cats, 10);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [form, setForm] = useState({ ...EMPTY });
  const [slugTouched, setSlugTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    try {
      const r = await fetch('/api/admin/categories');
      const d = await r.json();
      setCats(d.categories ?? []);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  function openNew() { setEditing(null); setForm({ ...EMPTY }); setSlugTouched(false); setError(''); setOpen(true); }
  function openEdit(c: Category) {
    setEditing(c);
    setForm({ name: c.name, slug: c.slug, description: c.description ?? '', sort_order: String(c.sort_order ?? 0), is_active: c.is_active !== false, images: c.image_url ? [c.image_url] : [] });
    setSlugTouched(true); setError(''); setOpen(true);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true); setError('');
    try {
      const r = await fetch(editing ? `/api/admin/categories/${editing.id}` : '/api/admin/categories', {
        method: editing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: form.name, slug: form.slug, description: form.description, sortOrder: form.sort_order, isActive: form.is_active, imageUrl: form.images[0] ?? '' }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Failed to save category');
      setOpen(false);
      setNotice(editing ? `“${form.name}” updated. The store shows the change now.` : `“${form.name}” added. It ${form.is_active ? 'is now visible on the store' : 'is hidden until you make it visible'}. Add products to it from Products.`);
      await load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function remove(c: Category) {
    if (!window.confirm(`Delete “${c.name}”? Categories that still contain products are hidden instead.`)) return;
    const r = await fetch(`/api/admin/categories/${c.id}`, { method: 'DELETE' });
    const d = await r.json().catch(() => ({}));
    setNotice(r.ok ? (d.message || 'Category deleted.') : d.error || 'Could not delete category');
    load();
  }

  const input = 'mt-1 w-full rounded-lg border border-[#EDE4D6] bg-white px-3 py-2 text-xs focus:border-[#B8955A] focus:outline-none focus:ring-2 focus:ring-[#B8955A]/20';

  return (
    <div className="p-4 sm:p-6 lg:p-10 space-y-5 sm:space-y-6 max-w-7xl mx-auto w-full">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#24211F]">Category Management</h1>
          <p className="mt-1 text-xs text-stone-500">Organise categories, images and storefront display order</p>
        </div>
        <button onClick={openNew} className="inline-flex items-center gap-1.5 self-start rounded-lg bg-[#681C2D] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#8B2B3F]"><Plus size={16} /> Add Category</button>
      </div>

      {notice && <div role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">{notice}</div>}

      <div className="overflow-hidden rounded-2xl border border-[#EDE4D6] bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="adm-table w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#EDE4D6] bg-[#FAF7F0] font-semibold text-stone-600">
                <th className="w-12 p-4">Order</th><th className="p-4">Category</th><th className="p-4">Slug</th><th className="p-4">Products</th><th className="p-4">Status</th><th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE4D6]">
              {paged.slice.map((c) => (
                <tr key={c.id} className="transition-colors hover:bg-[#FAF7F0]">
                  <td data-label="Order" className="adm-primary p-4 font-mono font-bold text-stone-400">{c.sort_order ?? '—'}</td>
                  <td data-label="Category" className="p-4">
                    <div className="flex items-center gap-2 font-bold text-stone-900">
                      {c.image_url ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={c.image_url} alt="" className="h-9 w-9 rounded-lg border border-[#EDE4D6] object-cover" /> : <div className="h-9 w-9 rounded-lg border border-dashed border-[#EDE4D6] bg-[#FAF7F0]" />}
                      {c.name}
                    </div>
                    {c.description && <div className="mt-0.5 line-clamp-1 max-w-[260px] text-stone-400">{c.description}</div>}
                  </td>
                  <td data-label="Slug" className="p-4"><code className="rounded bg-stone-100 px-2 py-1 font-mono text-[11px] text-stone-600">{c.slug}</code></td>
                  <td data-label="Products" className="p-4"><Link href={`/admin/products?category=${c.id}`} className="font-bold text-stone-700 underline-offset-2 hover:text-[#681C2D] hover:underline" title="See products in this category">{c.product_count}</Link></td>
                  <td data-label="Status" className="p-4">
                    {c.is_active ? <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700"><Eye size={10} /> Active</span>
                      : <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-semibold text-stone-500"><EyeOff size={10} /> Hidden</span>}
                  </td>
                  <td data-label="Actions" className="adm-actions p-4 text-right">
                    <div className="flex items-center justify-end gap-1">
                      {c.is_active && <Link href={`/categories/${c.slug}`} target="_blank" aria-label={`View ${c.name} on store`} title="View on store" className="rounded-lg p-1.5 text-stone-600 hover:bg-[#EDE4D6]"><Store size={14} /></Link>}
                      <button onClick={() => openEdit(c)} aria-label={`Edit ${c.name}`} className="rounded-lg p-1.5 text-stone-600 hover:bg-[#EDE4D6]"><Edit2 size={14} /></button>
                      <button onClick={() => remove(c)} aria-label={`Delete ${c.name}`} className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"><Trash2 size={14} /></button>
                    </div>
                  </td>
                </tr>
              ))}
              {!loading && cats.length === 0 && <tr><td colSpan={6} className="p-10 text-center text-stone-400">No categories yet. Add your first category to get started.</td></tr>}
              {loading && <tr><td colSpan={6} className="p-10 text-center text-stone-400">Loading…</td></tr>}
            </tbody>
          </table>
        </div>
        <Pager page={paged.page} pageSize={10} total={paged.total} onPage={paged.setPage} />
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 adm-overlay" role="dialog" aria-modal="true">
          <form onSubmit={save} className="adm-pop max-h-[92dvh] w-full max-w-lg space-y-4 overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-[#24211F]">{editing ? 'Edit category' : 'New category'}</h2>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="rounded p-1 text-stone-500 hover:bg-stone-100"><X size={18} /></button>
            </div>
            {error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">{error}</div>}
            <div className="grid grid-cols-2 gap-3 text-xs text-stone-700">
              <label className="col-span-2">Name *<input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value, ...(slugTouched ? {} : { slug: slugify(e.target.value) }) })} className={input} /></label>
              <label>Slug<input value={form.slug} onChange={(e) => { setSlugTouched(true); setForm({ ...form, slug: slugify(e.target.value) }); }} className={`${input} font-mono`} /></label>
              <label>Display order<input type="number" min="0" value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: e.target.value })} className={input} /></label>
              <label className="col-span-2">Description<textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={input} /></label>
              <div className="col-span-2"><ImageUploader bucket="category-images" max={1} label="Category image" value={form.images} onChange={(u) => setForm((p) => ({ ...p, images: u }))} /></div>
              <label className="col-span-2 flex items-center gap-2"><input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} /> Visible on storefront</label>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setOpen(false)} className="rounded-lg border border-[#EDE4D6] px-4 py-2 text-xs font-semibold text-stone-700 hover:bg-[#FAF7F0]">Cancel</button>
              <button type="submit" disabled={saving} className="rounded-lg bg-[#681C2D] px-5 py-2 text-xs font-semibold text-white hover:bg-[#8B2B3F] disabled:opacity-60">{saving ? 'Saving…' : 'Save category'}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
