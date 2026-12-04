'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Phone, MessageCircle, FileText } from 'lucide-react';
import { useSite } from '@/components/layout/SiteProvider';

const HIDE_ON = ['/cart', '/checkout', '/auth', '/forgot-password', '/wholesale'];

/** Phone-only quick actions: call, WhatsApp, bulk quote. Hidden on forms/checkout where it would get in the way. */
export function MobileActionBar() {
  const pathname = usePathname();
  const site = useSite();
  if (HIDE_ON.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return null;
  const phone = site.phones[0];
  const item = 'flex h-12 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-[#681C2D] transition-colors active:bg-[#681C2D]/10';
  return (
    <nav aria-label="Quick contact" className="fixed inset-x-0 bottom-0 z-40 border-t border-[#C6A46A]/40 bg-white/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_rgba(36,32,31,0.08)] md:hidden">
      <div className="mx-auto flex max-w-md divide-x divide-[#EDE4D6]">
        <a href={`tel:${phone.tel}`} className={item}><Phone size={18} aria-hidden />Call</a>
        <a href={`https://wa.me/${phone.wa}`} target="_blank" rel="noopener noreferrer" className={item}><MessageCircle size={18} aria-hidden />WhatsApp</a>
        <Link href="/wholesale" className={`${item} bg-[#681C2D] text-white active:bg-[#4A1420]`}><FileText size={18} aria-hidden />Bulk quote</Link>
      </div>
    </nav>
  );
}
