'use client';

import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Check, Loader2, Megaphone, Phone, Plus, RotateCcw, Share2, Trash2, Type } from 'lucide-react';
import { DEFAULT_ANNOUNCEMENTS, mergeSiteProfile, parsePhone } from '@/lib/site-profile';
import { BUSINESS } from '@/lib/constants';

type Saved = Record<string, any>;

const input = 'w-full rounded-lg border border-[#EDE4D6] bg-white px-3 py-2.5 text-base sm:text-sm text-[#24211F] outline-none transition focus:border-[#681C2D] focus:ring-2 focus:ring-[#681C2D]/15';
const label = 'mb-1 block text-xs font-semibold text-stone-600';
const hint = 'mt-1 text-[11px] text-stone-400';

function Card({ icon: Icon, title, desc, children }: { icon: React.ElementType; title: string; desc: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-[#EDE4D6] bg-white p-4 shadow-sm sm:p-6">
      <div className="mb-4 flex items-start gap-3 border-b border-[#EDE4D6] pb-4">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#681C2D]/10 text-[#681C2D]"><Icon size={18} aria-hidden /></span>
        <div><h2 className="font-display text-lg font-bold text-[#24211F]">{title}</h2><p className="text-xs text-stone-500">{desc}</p></div>
      </div>
      {children}
    </section>
  );
}

/** Owner-editable site content: tagline, contact details, announcement bar and social links. Blank fields use the verified defaults. */
export default function SiteContentForm({ initial }: { initial: Saved }) {
  const [f, setF] = useState({
    tagline: initial.tagline ?? '',
    email: initial.email ?? '',
    gstin: initial.gstin ?? '',
    officeHours: initial.officeHours ?? '',
    address: initial.address ?? '',
    phone1: initial.phone1 ?? '',
    phone2: initial.phone2 ?? '',
    instagram: initial.instagram ?? '',
    facebook: initial.facebook ?? '',
  });
  const [ann, setAnn] = useState<string[]>(Array.isArray(initial.announcements) && initial.announcements.length ? initial.announcements : []);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => { setF((p) => ({ ...p, [k]: e.target.value })); setMsg(null); };
  const preview = useMemo(() => mergeSiteProfile({ ...f, announcements: ann.map((a) => a.trim()).filter(Boolean) }), [f, ann]);
  const phoneBad = (v: string) => v.trim() !== '' && !parsePhone(v);
  const usingDefaultAnn = ann.length === 0;

  async function save(value: Record<string, unknown>, success: string) {
    setSaving(true); setMsg(null);
    try {
      const r = await fetch('/api/admin/settings', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: 'site_content', value }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || d.success === false) throw new Error(d.error || 'Could not save');
      setMsg({ kind: 'ok', text: success });
    } catch (e) {
      setMsg({ kind: 'err', text: (e as Error).message });
    } finally {
      setSaving(false);
    }
  }

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void save({ ...f, announcements: ann.map((a) => a.trim()).filter(Boolean) }, 'Saved. The website has been updated.');
  };

  async function resetAll() {
    if (!window.confirm('Reset the tagline, contact details, announcements and links to the original defaults?')) return;
    setF({ tagline: '', email: '', gstin: '', officeHours: '', address: '', phone1: '', phone2: '', instagram: '', facebook: '' });
    setAnn([]);
    await save({}, 'Reset to the original details.');
  }

  const move = (i: number, d: -1 | 1) => setAnn((a) => { const n = [...a]; const j = i + d; if (j < 0 || j >= n.length) return a; [n[i], n[j]] = [n[j], n[i]]; return n; });

  return (
    <form onSubmit={onSubmit} className="space-y-5 sm:space-y-6">
      <Card icon={Type} title="Tagline" desc="Shown in the footer and on the About page.">
        <label className={label} htmlFor="sc-tagline">Brand tagline</label>
        <textarea id="sc-tagline" rows={2} maxLength={160} value={f.tagline} onChange={set('tagline')} placeholder={BUSINESS.tagline} className={`${input} resize-none`} />
        <div className="mt-1 flex justify-between text-[11px] text-stone-400"><span>Leave blank to use the original tagline.</span><span>{f.tagline.length}/160</span></div>
        <p className="mt-3 rounded-lg bg-[#FAF7F0] px-3 py-2.5 text-sm italic text-stone-700">&ldquo;{preview.tagline}&rdquo;</p>
      </Card>

      <Card icon={Megaphone} title="Announcement bar" desc="The scrolling messages at the very top of every page (up to 6).">
        {usingDefaultAnn && <p className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">Showing the standard messages. Add your own below to replace them.</p>}
        <ul className="space-y-2">
          {ann.map((a, i) => (
            <li key={i} className="flex items-center gap-1.5">
              <input aria-label={`Announcement ${i + 1}`} value={a} maxLength={90} onChange={(e) => { const v = e.target.value; setAnn((x) => x.map((y, j) => (j === i ? v : y))); setMsg(null); }} className={input} placeholder="e.g. Diwali orders open: book by 15 October" />
              <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up" className="flex h-10 w-9 shrink-0 items-center justify-center rounded-lg text-stone-500 transition hover:bg-[#FAF7F0] disabled:opacity-30"><ArrowUp size={15} /></button>
              <button type="button" onClick={() => move(i, 1)} disabled={i === ann.length - 1} aria-label="Move down" className="flex h-10 w-9 shrink-0 items-center justify-center rounded-lg text-stone-500 transition hover:bg-[#FAF7F0] disabled:opacity-30"><ArrowDown size={15} /></button>
              <button type="button" onClick={() => setAnn((x) => x.filter((_, j) => j !== i))} aria-label="Remove announcement" className="flex h-10 w-9 shrink-0 items-center justify-center rounded-lg text-rose-600 transition hover:bg-rose-50"><Trash2 size={15} /></button>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" disabled={ann.length >= 6} onClick={() => setAnn((x) => [...x, ''])} className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#EDE4D6] px-3.5 text-xs font-semibold text-stone-700 transition hover:bg-[#FAF7F0] disabled:opacity-40"><Plus size={14} /> Add message</button>
          {ann.length === 0 && <button type="button" onClick={() => setAnn([...DEFAULT_ANNOUNCEMENTS])} className="inline-flex h-10 items-center rounded-lg px-3.5 text-xs font-semibold text-[#681C2D] hover:bg-[#681C2D]/5">Start from the standard messages</button>}
          {ann.length > 0 && <button type="button" onClick={() => setAnn([])} className="inline-flex h-10 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold text-stone-500 hover:bg-[#FAF7F0]"><RotateCcw size={13} /> Use standard messages</button>}
        </div>
        <div className="mt-4 overflow-hidden rounded-lg bg-gradient-to-r from-[#4A1020] via-[#681B2D] to-[#4A1020] px-4 py-2.5 text-center text-xs font-medium text-[#FAF7EF]" aria-label="Preview">{preview.announcements[0]}</div>
      </Card>

      <Card icon={Phone} title="Contact details" desc="Used in the header, footer, Contact page, About page and the call / WhatsApp buttons.">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={label} htmlFor="sc-p1">Main phone / WhatsApp</label>
            <input id="sc-p1" inputMode="tel" value={f.phone1} onChange={set('phone1')} placeholder={BUSINESS.phones[0].display} className={`${input} ${phoneBad(f.phone1) ? 'border-rose-400' : ''}`} />
            <p className={hint}>{phoneBad(f.phone1) ? 'Enter a 10-digit mobile number' : 'Used for the Call and WhatsApp buttons'}</p>
          </div>
          <div>
            <label className={label} htmlFor="sc-p2">Second phone</label>
            <input id="sc-p2" inputMode="tel" value={f.phone2} onChange={set('phone2')} placeholder={BUSINESS.phones[1].display} className={`${input} ${phoneBad(f.phone2) ? 'border-rose-400' : ''}`} />
            <p className={hint}>{phoneBad(f.phone2) ? 'Enter a 10-digit mobile number' : 'Optional'}</p>
          </div>
          <div>
            <label className={label} htmlFor="sc-email">Email</label>
            <input id="sc-email" type="email" value={f.email} onChange={set('email')} placeholder={BUSINESS.email} className={input} />
            <p className={hint}>Shown to customers. New enquiry alerts are also sent here.</p>
          </div>
          <div>
            <label className={label} htmlFor="sc-gst">GSTIN</label>
            <input id="sc-gst" value={f.gstin} onChange={set('gstin')} placeholder={BUSINESS.gstin} className={`${input} font-mono uppercase`} maxLength={15} />
          </div>
          <div className="sm:col-span-2">
            <label className={label} htmlFor="sc-addr">Address</label>
            <textarea id="sc-addr" rows={2} maxLength={240} value={f.address} onChange={set('address')} placeholder={BUSINESS.address.full} className={`${input} resize-none`} />
            <p className={hint}>Also moves the map pin on the Contact page. Include the street and area for a precise pin.</p>
          </div>
          <div className="sm:col-span-2">
            <label className={label} htmlFor="sc-hours">Office hours</label>
            <input id="sc-hours" value={f.officeHours} onChange={set('officeHours')} placeholder={BUSINESS.officeHours} className={input} maxLength={120} />
          </div>
        </div>
      </Card>

      <Card icon={Share2} title="Social links" desc="Shown as buttons in the footer when filled in.">
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className={label} htmlFor="sc-ig">Instagram link</label><input id="sc-ig" inputMode="url" value={f.instagram} onChange={set('instagram')} placeholder="https://instagram.com/yourpage" className={input} /></div>
          <div><label className={label} htmlFor="sc-fb">Facebook link</label><input id="sc-fb" inputMode="url" value={f.facebook} onChange={set('facebook')} placeholder="https://facebook.com/yourpage" className={input} /></div>
        </div>
      </Card>

      <div className="sticky bottom-0 z-10 -mx-4 flex flex-col-reverse items-stretch gap-2 border-t border-[#EDE4D6] bg-[#F4F1EA]/95 px-4 py-3 backdrop-blur sm:static sm:mx-0 sm:flex-row sm:items-center sm:justify-between sm:border-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
        <button type="button" onClick={resetAll} disabled={saving} className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg px-4 text-xs font-semibold text-stone-500 transition hover:bg-white disabled:opacity-50"><RotateCcw size={14} /> Reset to defaults</button>
        <div className="flex items-center gap-3">
          {msg && <p role="status" className={`flex items-center gap-1.5 text-xs font-semibold ${msg.kind === 'ok' ? 'text-emerald-700' : 'text-rose-700'}`}>{msg.kind === 'ok' && <Check size={14} />}{msg.text}</p>}
          <button type="submit" disabled={saving || phoneBad(f.phone1) || phoneBad(f.phone2)} className="inline-flex h-11 min-w-36 flex-1 items-center justify-center gap-2 rounded-lg bg-[#681C2D] px-6 text-sm font-semibold text-white shadow-sm transition hover:bg-[#8B2B3F] active:scale-[0.98] disabled:opacity-60 sm:flex-none">
            {saving ? <><Loader2 size={15} className="animate-spin" /> Saving…</> : 'Save changes'}
          </button>
        </div>
      </div>
    </form>
  );
}
