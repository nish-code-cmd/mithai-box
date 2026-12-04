'use client';

import React, { useState } from 'react';
import { Check, Loader2, MonitorSmartphone } from 'lucide-react';

export default function SignOutEverywhere() {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  async function run() {
    if (!window.confirm('Sign out of the admin panel on every other device? This device stays signed in.')) return;
    setBusy(true); setMsg(null);
    try {
      const r = await fetch('/api/admin/account/sessions', { method: 'POST' });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || d.success === false) throw new Error(d.error || 'Could not sign out other devices');
      setMsg({ ok: true, text: 'All other devices were signed out.' });
    } catch (e) { setMsg({ ok: false, text: (e as Error).message }); } finally { setBusy(false); }
  }
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" onClick={run} disabled={busy} className="inline-flex h-11 items-center gap-2 rounded-lg border border-[#EDE4D6] px-5 text-sm font-semibold text-stone-700 transition hover:bg-[#FAF7F0] disabled:opacity-60">
        {busy ? <Loader2 size={15} className="animate-spin" /> : <MonitorSmartphone size={15} />} Sign out other devices
      </button>
      {msg && <p role="status" className={`flex items-center gap-1.5 text-xs font-semibold ${msg.ok ? 'text-emerald-700' : 'text-rose-700'}`}>{msg.ok && <Check size={14} />}{msg.text}</p>}
    </div>
  );
}
