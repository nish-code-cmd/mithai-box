'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function CustomerStatusToggle({ id, isActive }: { id: string; isActive: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function toggle() {
    if (isActive && !window.confirm('Deactivate this customer account?')) return;
    setBusy(true); setError('');
    try {
      const r = await fetch(`/api/admin/customers/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ is_active: !isActive }) });
      const d = await r.json();
      if (!d.success) throw new Error(d.error || 'Update failed');
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" onClick={toggle} disabled={busy} className="rounded border border-[#EDE4D6] px-2 py-0.5 text-[10px] font-semibold text-stone-700 hover:bg-[#FAF7F0] disabled:opacity-50">
        {busy ? '…' : isActive ? 'Deactivate' : 'Activate'}
      </button>
      {error && <span role="alert" className="text-[10px] text-rose-600">{error}</span>}
    </>
  );
}
