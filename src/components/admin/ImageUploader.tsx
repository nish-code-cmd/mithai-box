'use client';

import React, { useCallback, useRef, useState } from 'react';
import { UploadCloud, Star, Trash2, ChevronLeft, ChevronRight, Link2, Loader2, AlertCircle, ImageIcon } from 'lucide-react';

const ACCEPT = 'image/jpeg,image/png,image/webp,image/avif';
const MAX_BYTES = 10 * 1024 * 1024;

type Bucket = 'product-images' | 'category-images';

interface Props {
  /** Current image URLs. The first one is the cover. */
  value: string[];
  onChange: (urls: string[]) => void;
  /** When set, images are attached to this existing product on the server (upload / reorder / delete are persisted immediately). */
  productId?: string;
  bucket?: Bucket;
  /** 1 = single image (e.g. category). */
  max?: number;
  label?: string;
}

interface Pending { id: string; name: string; preview: string; progress: number; error?: string }

function xhrUpload(url: string, form: FormData, onProgress: (pct: number) => void): Promise<any> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url);
    xhr.upload.onprogress = (e) => { if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100)); };
    xhr.onload = () => {
      let body: any = null;
      try { body = JSON.parse(xhr.responseText); } catch { /* non-JSON */ }
      if (xhr.status >= 200 && xhr.status < 300) resolve(body);
      else reject(new Error(body?.error || `Upload failed (${xhr.status})`));
    };
    xhr.onerror = () => reject(new Error('Network error during upload'));
    xhr.send(form);
  });
}

export default function ImageUploader({ value, onChange, productId, bucket = 'product-images', max = 12, label = 'Images' }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<Pending[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [confirmIdx, setConfirmIdx] = useState<number | null>(null);
  const [urlInput, setUrlInput] = useState('');
  const [error, setError] = useState('');
  // Latest list kept in a ref so concurrent uploads don't overwrite each other.
  const listRef = useRef(value);
  listRef.current = value;

  const commit = useCallback((next: string[]) => { listRef.current = next; onChange(next); }, [onChange]);

  async function persistOrder(next: string[]) {
    if (!productId) return;
    const r = await fetch(`/api/admin/products/${productId}/images`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ images: next }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || 'Could not save image order');
  }

  async function uploadFiles(files: File[]) {
    setError('');
    const room = max - listRef.current.length - pending.length;
    if (room <= 0) { setError(max === 1 ? 'Remove the current image before uploading another.' : `You can add up to ${max} images.`); return; }

    const accepted: File[] = [];
    for (const f of files.slice(0, room)) {
      if (!ACCEPT.split(',').includes(f.type)) { setError(`“${f.name}” is not a JPG, PNG, WebP or AVIF image.`); continue; }
      if (f.size > MAX_BYTES) { setError(`“${f.name}” is larger than 10MB.`); continue; }
      accepted.push(f);
    }
    if (files.length > room) setError(`Only ${room} more image${room === 1 ? '' : 's'} can be added.`);

    for (const file of accepted) {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const preview = URL.createObjectURL(file);
      setPending((p) => [...p, { id, name: file.name, preview, progress: 0 }]);
      try {
        const form = new FormData();
        let url: string;
        if (productId) {
          form.append('image', file);
          const res = await xhrUpload(`/api/admin/products/${productId}/images`, form, (pct) => setPending((p) => p.map((x) => (x.id === id ? { ...x, progress: pct } : x))));
          commit(res.images as string[]);
          url = '';
        } else {
          form.append('file', file);
          form.append('bucket', bucket);
          const res = await xhrUpload('/api/admin/upload', form, (pct) => setPending((p) => p.map((x) => (x.id === id ? { ...x, progress: pct } : x))));
          url = res.url as string;
          commit([...listRef.current, url]);
        }
        URL.revokeObjectURL(preview);
        setPending((p) => p.filter((x) => x.id !== id));
      } catch (err) {
        setPending((p) => p.map((x) => (x.id === id ? { ...x, error: (err as Error).message, progress: 0 } : x)));
      }
    }
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    if (dragIndex !== null) return; // reorder drag, not a file drop
    const files = Array.from(e.dataTransfer.files);
    if (files.length) void uploadFiles(files);
  }

  async function reorder(from: number, to: number) {
    if (to < 0 || to >= value.length || from === to) return;
    const prev = value;
    const next = [...value];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    commit(next);
    try { await persistOrder(next); } catch (err) { commit(prev); setError((err as Error).message); }
  }

  async function remove(idx: number) {
    const url = value[idx];
    setConfirmIdx(null);
    setError('');
    try {
      if (productId) {
        const r = await fetch(`/api/admin/products/${productId}/images`, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ imageUrl: url }) });
        const d = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(d.error || 'Could not delete image');
        commit(d.images as string[]);
      } else {
        commit(value.filter((_, i) => i !== idx));
        // Not yet saved anywhere: clean the orphaned storage object (best effort; server refuses if it is in use).
        void fetch('/api/admin/upload', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url }) }).catch(() => undefined);
      }
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function addUrl() {
    const u = urlInput.trim();
    setError('');
    if (!/^https?:\/\/\S+$/i.test(u)) { setError('Enter a full image URL starting with http:// or https://'); return; }
    if (value.length >= max) { setError(`You can add up to ${max} image${max === 1 ? '' : 's'}.`); return; }
    if (value.includes(u)) { setError('That image is already added.'); return; }
    const next = [...value, u];
    if (productId) {
      // Persist URL-only images through the product update endpoint.
      const r = await fetch(`/api/admin/products/${productId}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ images: next }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { setError(d.error || 'Could not add image URL'); return; }
    }
    commit(next);
    setUrlInput('');
  }

  const busy = pending.some((p) => !p.error);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-stone-700">{label}</span>
        <span className="text-[10.5px] text-stone-400">{value.length}/{max} · JPG, PNG, WebP, AVIF · max 10MB · optimised to WebP</span>
      </div>

      <div
        onDragOver={(e) => { e.preventDefault(); if (dragIndex === null) setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        className={`rounded-xl border-2 border-dashed p-4 transition-colors ${dragOver ? 'border-[#B8955A] bg-[#B8955A]/10' : 'border-[#EDE4D6] bg-[#FAF7F0]'}`}
      >
        {value.length + pending.length > 0 && (
          <ul className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {value.map((url, i) => (
              <li
                key={url}
                draggable
                onDragStart={() => setDragIndex(i)}
                onDragEnd={() => setDragIndex(null)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => { e.preventDefault(); e.stopPropagation(); if (dragIndex !== null) void reorder(dragIndex, i); setDragIndex(null); }}
                className={`group relative aspect-square overflow-hidden rounded-lg border bg-white ${i === 0 ? 'border-[#B8955A] ring-2 ring-[#B8955A]/40' : 'border-[#EDE4D6]'} ${dragIndex === i ? 'opacity-40' : ''}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt={`Image ${i + 1}`} className="h-full w-full object-cover" loading="lazy" />
                {i === 0 && <span className="absolute left-1.5 top-1.5 rounded bg-[#B8955A] px-1.5 py-0.5 text-[9px] font-bold uppercase text-white">Cover</span>}
                <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-1 bg-gradient-to-t from-black/70 to-transparent p-1.5 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                  <div className="flex gap-1">
                    <button type="button" aria-label="Move left" disabled={i === 0} onClick={() => reorder(i, i - 1)} className="rounded bg-white/90 p-1 text-stone-700 hover:bg-white disabled:opacity-40"><ChevronLeft size={12} /></button>
                    <button type="button" aria-label="Move right" disabled={i === value.length - 1} onClick={() => reorder(i, i + 1)} className="rounded bg-white/90 p-1 text-stone-700 hover:bg-white disabled:opacity-40"><ChevronRight size={12} /></button>
                    {i !== 0 && <button type="button" aria-label="Set as cover" title="Set as cover" onClick={() => reorder(i, 0)} className="rounded bg-white/90 p-1 text-[#B8955A] hover:bg-white"><Star size={12} /></button>}
                  </div>
                  <button type="button" aria-label="Delete image" onClick={() => setConfirmIdx(i)} className="rounded bg-white/90 p-1 text-rose-600 hover:bg-white"><Trash2 size={12} /></button>
                </div>
                {confirmIdx === i && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/75 p-2 text-center">
                    <p className="text-[11px] font-semibold text-white">Delete this image?</p>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => remove(i)} className="rounded bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white">Delete</button>
                      <button type="button" onClick={() => setConfirmIdx(null)} className="rounded bg-white px-2.5 py-1 text-[11px] font-semibold text-stone-700">Keep</button>
                    </div>
                  </div>
                )}
              </li>
            ))}
            {pending.map((p) => (
              <li key={p.id} className="relative aspect-square overflow-hidden rounded-lg border border-[#EDE4D6] bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.preview} alt={p.name} className="h-full w-full object-cover opacity-60" />
                {p.error ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-white/90 p-2 text-center">
                    <AlertCircle size={16} className="text-rose-600" />
                    <p className="text-[10px] text-rose-700">{p.error}</p>
                    <button type="button" onClick={() => setPending((x) => x.filter((y) => y.id !== p.id))} className="text-[10px] font-semibold text-stone-600 underline">Dismiss</button>
                  </div>
                ) : (
                  <div className="absolute inset-x-2 bottom-2">
                    <div className="mb-1 flex items-center gap-1 text-[10px] font-semibold text-stone-800"><Loader2 size={11} className="animate-spin" /> {p.progress < 100 ? `${p.progress}%` : 'Optimising…'}</div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-stone-200"><div className="h-full bg-[#681C2D] transition-[width] duration-150" style={{ width: `${p.progress}%` }} /></div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={value.length + pending.length >= max}
          className="flex w-full flex-col items-center gap-1.5 rounded-lg py-4 text-center text-xs text-stone-600 transition-colors hover:text-[#681C2D] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? <Loader2 size={22} className="animate-spin text-[#B8955A]" /> : value.length === 0 ? <ImageIcon size={24} className="text-[#B8955A]" /> : <UploadCloud size={22} className="text-[#B8955A]" />}
          <span className="font-semibold">Drag &amp; drop {max === 1 ? 'an image' : 'images'} here, or click to browse</span>
          {max > 1 && <span className="text-[10.5px] text-stone-400">Drag thumbnails to reorder · the first image is the cover</span>}
        </button>
        <input ref={inputRef} type="file" accept={ACCEPT} multiple={max > 1} hidden onChange={(e) => { const f = Array.from(e.target.files ?? []); e.target.value = ''; if (f.length) void uploadFiles(f); }} />
      </div>

      <div className="flex gap-2">
        <div className="relative flex-1">
          <Link2 size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-stone-400" />
          <input
            type="url"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void addUrl(); } }}
            placeholder="…or paste an image URL"
            className="w-full rounded-lg border border-[#EDE4D6] bg-white py-2 pl-8 pr-3 text-xs focus:border-[#B8955A] focus:outline-none focus:ring-2 focus:ring-[#B8955A]/20"
          />
        </div>
        <button type="button" onClick={() => void addUrl()} className="rounded-lg border border-[#EDE4D6] bg-white px-3 text-xs font-semibold text-stone-700 hover:bg-[#FAF7F0]">Add URL</button>
      </div>

      {error && <p role="alert" className="flex items-center gap-1.5 text-xs text-rose-700"><AlertCircle size={13} /> {error}</p>}
    </div>
  );
}
