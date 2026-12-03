'use client';

import React, { useEffect, useState } from 'react';

const DEFAULTS = { free_shipping_threshold: '15000', standard_shipping_charge: '149', gst_percent: '12' };

export default function CommerceRulesForm() {
  const [v, setV] = useState(DEFAULTS);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    fetch('/api/admin/settings')
      .then((r) => r.json())
      .then((d) => {
        const row = d.success ? (d.data as any[]).find((s) => s.key === 'commerce_rules') : null;
        if (row?.value) {
          setV({
            free_shipping_threshold: String(row.value.free_shipping_threshold ?? DEFAULTS.free_shipping_threshold),
            standard_shipping_charge: String(row.value.standard_shipping_charge ?? DEFAULTS.standard_shipping_charge),
            gst_percent: String(row.value.gst_percent ?? DEFAULTS.gst_percent),
          });
        }
      })
      .catch(() => undefined);
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true); setMsg(null);
    try {
      const r = await fetch('/api/admin/settings', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: 'commerce_rules', value: v }) });
      const d = await r.json();
      setMsg(d.success ? { ok: true, text: 'Saved. New rules apply to the next checkout.' } : { ok: false, text: d.error || 'Could not save' });
    } catch {
      setMsg({ ok: false, text: 'Network error' });
    } finally {
      setSaving(false);
    }
  }

  const input = 'mt-1 w-full rounded-lg border border-[#EDE4D6] bg-white px-3 py-2 text-sm focus:border-[#B8955A] focus:outline-none focus:ring-2 focus:ring-[#B8955A]/20';
  return (
    <form onSubmit={save} className="grid grid-cols-1 gap-4 text-xs text-stone-700 sm:grid-cols-3">
      <label>Free shipping above (₹)<input type="number" min="0" required value={v.free_shipping_threshold} onChange={(e) => setV({ ...v, free_shipping_threshold: e.target.value })} className={input} /></label>
      <label>Standard shipping charge (₹)<input type="number" min="0" required value={v.standard_shipping_charge} onChange={(e) => setV({ ...v, standard_shipping_charge: e.target.value })} className={input} /></label>
      <label>GST (%)<input type="number" min="0" max="100" step="0.01" required value={v.gst_percent} onChange={(e) => setV({ ...v, gst_percent: e.target.value })} className={input} /></label>
      <div className="flex items-center gap-3 sm:col-span-3">
        <button type="submit" disabled={saving} className="rounded-lg bg-[#681C2D] px-5 py-2 text-xs font-semibold text-white hover:bg-[#8B2B3F] disabled:opacity-60">{saving ? 'Saving…' : 'Save rules'}</button>
        {msg && <span role="status" className={msg.ok ? 'text-emerald-700' : 'text-rose-700'}>{msg.text}</span>}
      </div>
    </form>
  );
}
