'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard, Package, ShoppingCart, Warehouse, Users, Tag, MessageSquare,
  Settings, LogOut, FolderTree, ShoppingBag, X, ExternalLink, ChevronRight, ShieldCheck,
} from 'lucide-react';
import HamburgerIcon from '@/components/ui/HamburgerIcon';
import { useDrawer } from '@/hooks/useDrawer';

const GROUPS = [
  { title: 'Overview', items: [{ label: 'Dashboard', href: '/admin', icon: LayoutDashboard }] },
  {
    title: 'Catalogue',
    items: [
      { label: 'Products', href: '/admin/products', icon: Package },
      { label: 'Categories', href: '/admin/categories', icon: FolderTree },
      { label: 'Inventory', href: '/admin/inventory', icon: Warehouse },
    ],
  },
  {
    title: 'Sales',
    items: [
      { label: 'Orders', href: '/admin/orders', icon: ShoppingCart },
      { label: 'Active Carts', href: '/admin/carts', icon: ShoppingBag },
      { label: 'Coupons', href: '/admin/coupons', icon: Tag },
    ],
  },
  {
    title: 'People',
    items: [
      { label: 'Customers', href: '/admin/customers', icon: Users },
      { label: 'Enquiries', href: '/admin/enquiries', icon: MessageSquare },
    ],
  },
  { title: 'System', items: [{ label: 'Settings', href: '/admin/settings', icon: Settings }, { label: 'Security', href: '/admin/security', icon: ShieldCheck }] },
];
const ALL = GROUPS.flatMap((g) => g.items);

export default function AdminShell({ name, role, children }: { name: string; role: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const menuBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => setOpen(false), [pathname]);
  // The drawer only exists below md; close it if the window grows past that while it is open.
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const on = () => mq.matches && setOpen(false);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  useDrawer(open, () => setOpen(false), panelRef, menuBtn);

  const isActive = (href: string) => (href === '/admin' ? pathname === '/admin' : pathname.startsWith(href));
  const current = pathname.startsWith('/admin/account') ? 'My Account' : ([...ALL].reverse().find((i) => isActive(i.href))?.label ?? 'Admin');

  async function signOut() {
    setSigningOut(true);
    try {
      await fetch('/api/admin/auth/logout', { method: 'POST' });
    } finally {
      window.location.href = '/admin/login';
    }
  }

  const sidebar = (
    <div className="flex h-full flex-col bg-[#1A100D]">
      <div className="flex shrink-0 items-center gap-3 border-b border-white/5 px-5 pb-4 pt-5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#B8955A]/50 bg-[#681C2D] font-display text-lg font-bold text-[#CBA96E]">M</div>
        <div className="min-w-0">
          <div className="text-sm font-bold text-[#FAF7F0]">Admin Panel</div>
          <div className="text-[10.5px] text-white/40">Ajay Packers · Mirzapur</div>
        </div>
      </div>
      <nav className="adm-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-2.5 py-1" aria-label="Admin">
        {GROUPS.map((g) => (
          <div key={g.title}>
            <div className="px-2.5 pb-0.5 pt-2.5 text-[10px] font-bold uppercase tracking-[0.1em] text-white/25">{g.title}</div>
            {g.items.map(({ label, href, icon: Icon }) => {
              const active = isActive(href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  className={`group relative mb-0.5 flex min-h-10 items-center gap-2.5 rounded-[10px] px-3 py-2 text-[13.5px] md:min-h-9 md:py-1.5 font-medium transition-[background-color,color,transform] duration-200 md:min-h-0 ${
                    active ? 'bg-[#681C2D] text-[#FAF7F0] shadow-sm' : 'text-white/65 hover:bg-white/[0.07] hover:text-[#FAF7F0]'
                  }`}
                >
                  <span aria-hidden className={`absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r bg-[#CBA96E] transition-[opacity,transform] duration-200 ${active ? 'scale-y-100 opacity-100' : 'scale-y-50 opacity-0'}`} />
                  <Icon size={16} className={`transition-transform duration-200 group-hover:translate-x-0.5 ${active ? 'text-[#CBA96E]' : 'opacity-70'}`} />
                  {label}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
      <div className="shrink-0 border-t border-white/5 p-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))]">
        <Link
          href="/admin/account"
          aria-current={isActive('/admin/account') ? 'page' : undefined}
          className={`mb-1.5 flex items-center gap-2.5 rounded-[10px] px-3 py-2 transition-colors ${isActive('/admin/account') ? 'bg-[#681C2D]' : 'bg-white/[0.04] hover:bg-white/[0.09]'}`}
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#681C2D] to-[#B8955A] text-xs font-bold text-white">
            {name.charAt(0).toUpperCase() || 'A'}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[12.5px] font-semibold text-[#FAF7F0]">{name}</div>
            <div className="text-[10.5px] text-white/45">{role === 'superadmin' ? 'Super Admin' : 'Admin'} · My account</div>
          </div>
          <ChevronRight size={15} className="shrink-0 text-white/35" aria-hidden />
        </Link>
        <div className="grid grid-cols-2 gap-1.5">
          <a href="/" target="_blank" rel="noopener noreferrer" className="flex min-h-10 items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-[12.5px] text-white/60 transition-colors hover:bg-white/[0.07] hover:text-[#FAF7F0]">
            <ExternalLink size={14} /> Storefront
          </a>
          <button
            type="button"
            onClick={signOut}
            disabled={signingOut}
            className="flex min-h-10 items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-[12.5px] text-red-400/80 transition-colors hover:bg-red-500/10 hover:text-red-400 disabled:opacity-60"
          >
            <LogOut size={14} /> {signingOut ? 'Signing out…' : 'Sign Out'}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-dvh bg-[#F4F1EA] text-[#24211F]" style={{ fontFamily: 'Inter, -apple-system, sans-serif' }}>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 md:block">{sidebar}</aside>

      {/* Mobile top bar */}
      <div className="fixed inset-x-0 top-0 z-40 flex h-[calc(3.5rem+env(safe-area-inset-top))] items-center justify-between bg-[#1A100D] px-2 pt-[env(safe-area-inset-top)] shadow-[0_2px_12px_rgba(0,0,0,0.25)] md:hidden">
        <button
          ref={menuBtn}
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          aria-controls="admin-menu"
          className="flex h-11 w-11 items-center justify-center rounded-lg text-[#FAF7F0] transition-colors hover:bg-white/10 active:bg-white/15"
        >
          <HamburgerIcon open={open} />
        </button>
        <span className="truncate px-2 text-sm font-bold text-[#FAF7F0]">{current}</span>
        <a href="/" target="_blank" rel="noopener noreferrer" aria-label="View storefront" className="flex h-11 w-11 items-center justify-center rounded-lg text-[#CBA96E] transition-colors hover:bg-white/10">
          <ExternalLink size={18} />
        </a>
      </div>

      {/* Mobile drawer */}
      <div
        className={`fixed inset-0 z-50 md:hidden ${open ? 'visible' : 'invisible pointer-events-none delay-300 [transition-property:visibility]'}`}
        inert={!open}
      >
        <div onClick={() => setOpen(false)} className={`absolute inset-0 bg-black/55 transition-opacity duration-300 will-change-[opacity] ${open ? 'opacity-100' : 'opacity-0'}`} />
        <div
          id="admin-menu"
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-label="Admin menu"
          tabIndex={-1}
          className={`outline-none absolute inset-y-0 left-0 w-[min(82vw,18rem)] shadow-2xl transition-transform duration-[340ms] ease-[cubic-bezier(0.22,0.8,0.3,1)] will-change-transform motion-reduce:transition-none ${open ? 'translate-x-0' : '-translate-x-full'}`}
        >
          <button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="absolute right-2 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-lg text-white/70 transition-colors hover:bg-white/10">
            <X size={18} />
          </button>
          {sidebar}
        </div>
      </div>

      <main className="min-w-0 flex-1 overflow-x-clip pt-[calc(3.5rem+env(safe-area-inset-top))] md:pl-60 md:pt-0">{children}</main>
    </div>
  );
}
