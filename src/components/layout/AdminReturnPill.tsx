'use client';

import { useEffect, useState } from 'react';
import { LayoutDashboard, X } from 'lucide-react';

/**
 * Shown to a signed-in admin while browsing the public site: one tap returns to the admin panel.
 * Reads a non-sensitive marker cookie (set at admin sign-in); the panel itself is still protected by the real session.
 */
export function AdminReturnPill() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    let dismissed = false;
    try { dismissed = sessionStorage.getItem('mb_hide_admin_pill') === '1'; } catch { /* storage blocked */ }
    setShow(!dismissed && /(?:^|;\s*)mb_is_admin=1/.test(document.cookie));
  }, []);

  if (!show) return null;
  return (
    <div className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] left-3 z-40 flex items-center overflow-hidden rounded-full border border-[#C6A46A]/60 bg-[#1A100D] text-white shadow-[0_8px_24px_rgba(0,0,0,0.3)] md:bottom-5 md:left-5">
      <a href="/admin" className="flex h-11 items-center gap-2 pl-4 pr-3 text-[13px] font-semibold transition-colors hover:bg-white/10">
        <LayoutDashboard size={16} className="text-[#CBA96E]" aria-hidden /> Back to Admin
      </a>
      <button
        type="button"
        aria-label="Hide admin shortcut"
        onClick={() => { try { sessionStorage.setItem('mb_hide_admin_pill', '1'); } catch { /* ignore */ } setShow(false); }}
        className="flex h-11 w-10 items-center justify-center text-white/60 transition-colors hover:bg-white/10 hover:text-white"
      >
        <X size={15} aria-hidden />
      </button>
    </div>
  );
}
