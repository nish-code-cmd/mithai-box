'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Save, AlertCircle, CheckCircle2, Plus, Trash2 } from 'lucide-react';
import ImageUploader from './ImageUploader';

type Tier = { minQty: string; maxQty: string; pricePerUnit: string };
interface FormState {
  name: string; slug: string; sku: string; category_id: string; description: string;
  base_price: string; mrp: string; wholesale_price: string; min_order_qty: string; unit: string;
  stock: string; low_stock_threshold: string; gst_percent: string; hsn_code: string; weight_grams: string; tags: string;
  dim_l: string; dim_w: string; dim_h: string; dim_unit: 'cm' | 'mm' | 'in';
  compartments: string; materials: string; colors: string; finishes: string; board_gsm: string;
  is_active: boolean; is_featured: boolean; is_new_arrival: boolean; is_bestseller: boolean; is_customizable: boolean; is_food_grade: boolean;
  tiers: Tier[]; images: string[];
}

const EMPTY: FormState = {
  name: '', slug: '', sku: '', category_id: '', description: '',
  base_price: '', mrp: '', wholesale_price: '', min_order_qty: '50', unit: 'piece',
  stock: '0', low_stock_threshold: '15', gst_percent: '12', hsn_code: '4819', weight_grams: '', tags: '',
  dim_l: '', dim_w: '', dim_h: '', dim_unit: 'cm',
  compartments: '', materials: '', colors: '', finishes: '', board_gsm: '',
  is_active: true, is_featured: false, is_new_arrival: false, is_bestseller: false, is_customizable: true, is_food_grade: true,
  tiers: [], images: [],
};

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
const str = (v: unknown) => (v === null || v === undefined ? '' : String(v));

function fromProduct(p: any): FormState {
  const d = p.dimensions ?? {};
  return {
    ...EMPTY,
    name: str(p.name), slug: str(p.slug), sku: str(p.sku), category_id: str(p.category_id), description: str(p.description),
    base_price: str(p.base_price), mrp: str(p.mrp), wholesale_price: str(p.wholesale_price), min_order_qty: str(p.min_order_qty ?? 1), unit: str(p.unit || 'piece'),
    stock: str(p.stock ?? 0), low_stock_threshold: str(p.low_stock_threshold ?? 15), gst_percent: str(p.gst_percent ?? 12), hsn_code: str(p.hsn_code), weight_grams: str(p.weight_grams), tags: (p.tags ?? []).join(', '),
    dim_l: str(d.length), dim_w: str(d.width), dim_h: str(d.height), dim_unit: d.unit ?? 'cm',
    compartments: str(p.compartments), materials: (p.materials ?? []).join(', '), colors: (p.colors ?? []).join(', '), finishes: (p.finishes ?? []).join(', '), board_gsm: str(p.board_gsm),
    is_active: !!p.is_active, is_featured: !!p.is_featured, is_new_arrival: !!p.is_new_arrival, is_bestseller: !!p.is_bestseller, is_customizable: p.is_customizable !== false, is_food_grade: p.is_food_grade !== false,
    tiers: (Array.isArray(p.bulk_pricing_tiers) ? p.bulk_pricing_tiers : []).map((t: any) => ({ minQty: str(t.minQty ?? t.min_qty), maxQty: str(t.maxQty ?? t.max_qty), pricePerUnit: str(t.pricePerUnit ?? t.price_per_unit) })),
    images: (Array.isArray(p.images) ? p.images : []).map((i: any) => (typeof i === 'string' ? i : i?.url)).filter(Boolean),
  };
}

function toPayload(f: FormState, includeImages: boolean) {
  const hasDim = f.dim_l || f.dim_w || f.dim_h;
  return {
    name: f.name.trim(), slug: f.slug.trim(), sku: f.sku.trim(), category_id: f.category_id, description: f.description,
    base_price: f.base_price, mrp: f.mrp, wholesale_price: f.wholesale_price, min_order_qty: f.min_order_qty, unit: f.unit,
    stock: f.stock, low_stock_threshold: f.low_stock_threshold, gst_percent: f.gst_percent, hsn_code: f.hsn_code, weight_grams: f.weight_grams, tags: f.tags,
    dimensions: hasDim ? { length: f.dim_l || 0, width: f.dim_w || 0, height: f.dim_h || 0, unit: f.dim_unit } : null,
    compartments: f.compartments, materials: f.materials, colors: f.colors, finishes: f.finishes, board_gsm: f.board_gsm,
    is_active: f.is_active, is_featured: f.is_featured, is_new_arrival: f.is_new_arrival, is_bestseller: f.is_bestseller, is_customizable: f.is_customizable, is_food_grade: f.is_food_grade,
    bulk_pricing_tiers: f.tiers.filter((t) => t.minQty && t.pricePerUnit).map((t) => ({ minQty: t.minQty, maxQty: t.maxQty, pricePerUnit: t.pricePerUnit })),
    ...(includeImages ? { images: f.images } : {}),
  };
}

const input = 'mt-1 w-full rounded-lg border border-[#EDE4D6] bg-white px-3 py-2 text-xs focus:border-[#B8955A] focus:outline-none focus:ring-2 focus:ring-[#B8955A]/20';
const card = 'space-y-4 rounded-2xl border border-[#EDE4D6] bg-white p-5 shadow-sm';

export default function ProductForm({ productId }: { productId?: string }) {
  const router = useRouter();
  const editing = Boolean(productId);
  const [f, setF] = useState<FormState>(EMPTY);
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(editing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [slugTouched, setSlugTouched] = useState(editing);

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => { setF((p) => ({ ...p, [k]: v })); setSaved(false); };

  useEffect(() => {
    fetch('/api/admin/categories').then((r) => r.json()).then((d) => setCategories(d.categories ?? [])).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!productId) return;
    fetch(`/api/admin/products/${productId}`)
      .then((r) => r.json())
      .then((d) => { if (d.product) setF(fromProduct(d.product)); else setError(d.error || 'Product not found'); })
      .catch(() => setError('Could not load product'))
      .finally(() => setLoading(false));
  }, [productId]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true); setError(''); setSaved(false);
    try {
      const r = await fetch(editing ? `/api/admin/products/${productId}` : '/api/admin/products', {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        // Existing products persist images immediately through the uploader, so they are not re-sent here.
        body: JSON.stringify(toPayload(f, !editing)),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Failed to save product');
      if (editing) { setSaved(true); router.refresh(); }
      else router.push(`/admin/products/${d.product.id}/edit`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function archive() {
    if (!productId || !window.confirm('Remove this product? Products that have been ordered are archived instead of deleted.')) return;
    const r = await fetch(`/api/admin/products/${productId}`, { method: 'DELETE' });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { setError(d.error || 'Could not remove product'); return; }
    router.push('/admin/products');
  }

  if (loading) return <div className="p-10 text-center text-xs text-stone-500">Loading product…</div>;

  const num = (k: keyof FormState, label: string, extra: Record<string, unknown> = {}) => (
    <label className="text-xs text-stone-700">{label}<input type="number" min="0" step="any" value={f[k] as string} onChange={(e) => set(k, e.target.value as never)} className={input} {...extra} /></label>
  );
  const txt = (k: keyof FormState, label: string, extra: Record<string, unknown> = {}) => (
    <label className="text-xs text-stone-700">{label}<input value={f[k] as string} onChange={(e) => set(k, e.target.value as never)} className={input} {...extra} /></label>
  );

  return (
    <form onSubmit={submit} className="mx-auto w-full max-w-5xl space-y-5 p-4 sm:space-y-6 sm:p-6 lg:p-10">
      <Link href="/admin/products" className="inline-flex items-center gap-1.5 text-xs text-stone-600 hover:text-[#681C2D]"><ArrowLeft size={14} /> Back to products</Link>
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold text-[#24211F]">{editing ? 'Edit product' : 'Add product'}</h1>
        <div className="flex gap-2">
          {editing && <button type="button" onClick={archive} className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"><Trash2 size={13} /> Remove</button>}
          <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 rounded-lg bg-[#681C2D] px-5 py-2 text-xs font-semibold text-white hover:bg-[#8B2B3F] disabled:opacity-60"><Save size={13} /> {saving ? 'Saving…' : editing ? 'Save changes' : 'Create product'}</button>
        </div>
      </div>

      {error && <div role="alert" className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800"><AlertCircle size={16} className="shrink-0" />{error}</div>}
      {saved && <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-800"><CheckCircle2 size={16} className="shrink-0" />Product saved.</div>}

      <section className={card}>
        <h2 className="font-display text-lg font-bold">Basics</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="text-xs text-stone-700">Name *<input required value={f.name} onChange={(e) => { set('name', e.target.value); if (!slugTouched) set('slug', slugify(e.target.value)); }} className={input} /></label>
          <label className="text-xs text-stone-700">Slug *<input required value={f.slug} onChange={(e) => { setSlugTouched(true); set('slug', slugify(e.target.value)); }} className={`${input} font-mono`} /></label>
          {txt('sku', 'SKU', { className: `${input} font-mono` })}
          <label className="text-xs text-stone-700">Category
            <select value={f.category_id} onChange={(e) => set('category_id', e.target.value)} className={input}>
              <option value="">— None —</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label className="text-xs text-stone-700 sm:col-span-2">Description<textarea rows={4} value={f.description} onChange={(e) => set('description', e.target.value)} className={input} /></label>
          {txt('tags', 'Tags (comma separated)')}
        </div>
      </section>

      <section className={card}>
        <h2 className="font-display text-lg font-bold">Images</h2>
        {editing
          ? <ImageUploader productId={productId} value={f.images} onChange={(u) => setF((p) => ({ ...p, images: u }))} />
          : <ImageUploader value={f.images} onChange={(u) => set('images', u)} />}
      </section>

      <section className={card}>
        <h2 className="font-display text-lg font-bold">Pricing &amp; stock</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {num('base_price', 'Price per piece (₹) *', { required: true })}
          {num('mrp', 'MRP (₹)')}
          {num('wholesale_price', 'Wholesale price (₹)')}
          {num('min_order_qty', 'Minimum order qty *', { required: true, min: 1 })}
          {txt('unit', 'Unit')}
          {num('stock', 'Stock on hand')}
          {num('low_stock_threshold', 'Low-stock alert at')}
          {num('gst_percent', 'GST %')}
          {txt('hsn_code', 'HSN code')}
          {num('weight_grams', 'Weight (g)')}
        </div>

        <div className="space-y-2 border-t border-[#EDE4D6] pt-4">
          <div className="flex items-center justify-between">
            <div><h3 className="text-sm font-bold">Bulk pricing slabs</h3><p className="text-[10.5px] text-stone-400">Price per piece when the order quantity falls in a slab. Leave “To” empty for open-ended.</p></div>
            <button type="button" onClick={() => set('tiers', [...f.tiers, { minQty: '', maxQty: '', pricePerUnit: '' }])} className="inline-flex items-center gap-1 rounded-lg border border-[#EDE4D6] px-3 py-1.5 text-xs font-semibold hover:bg-[#FAF7F0]"><Plus size={12} /> Add slab</button>
          </div>
          {f.tiers.map((t, i) => (
            <div key={i} className="grid grid-cols-[1fr_1fr_1fr_auto] items-end gap-2 text-xs">
              {(['minQty', 'maxQty', 'pricePerUnit'] as const).map((k, idx) => (
                <label key={k}>{['From qty', 'To qty', '₹ / piece'][idx]}<input type="number" min="0" step="any" value={t[k]} onChange={(e) => set('tiers', f.tiers.map((x, j) => (j === i ? { ...x, [k]: e.target.value } : x)))} className={input} /></label>
              ))}
              <button type="button" aria-label="Remove slab" onClick={() => set('tiers', f.tiers.filter((_, j) => j !== i))} className="mb-1 rounded p-2 text-rose-600 hover:bg-rose-50"><Trash2 size={14} /></button>
            </div>
          ))}
        </div>
      </section>

      <section className={card}>
        <h2 className="font-display text-lg font-bold">Packaging specification</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {num('dim_l', 'Length')}{num('dim_w', 'Width')}{num('dim_h', 'Height')}
          <label className="text-xs text-stone-700">Unit<select value={f.dim_unit} onChange={(e) => set('dim_unit', e.target.value as FormState['dim_unit'])} className={input}><option value="cm">cm</option><option value="mm">mm</option><option value="in">in</option></select></label>
          {num('compartments', 'Compartments', { min: 1 })}
          {num('board_gsm', 'Board GSM')}
          {txt('materials', 'Materials (comma separated)')}
          {txt('colors', 'Colours (comma separated)')}
          {txt('finishes', 'Finishes (comma separated)')}
        </div>
      </section>

      <section className={card}>
        <h2 className="font-display text-lg font-bold">Visibility</h2>
        <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
          {([['is_active', 'Active (visible in store)'], ['is_featured', 'Featured'], ['is_new_arrival', 'New arrival'], ['is_bestseller', 'Bestseller'], ['is_customizable', 'Custom branding available'], ['is_food_grade', 'Food-grade board']] as const).map(([k, label]) => (
            <label key={k} className="flex items-center gap-2"><input type="checkbox" checked={f[k]} onChange={(e) => set(k, e.target.checked as never)} /> {label}</label>
          ))}
        </div>
      </section>
    </form>
  );
}
