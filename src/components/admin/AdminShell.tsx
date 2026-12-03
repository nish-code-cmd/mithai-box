'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard, Package, ShoppingCart, Warehouse, Users, Tag, MessageSquare,
  Settings, LogOut, FolderTree, ShoppingBag, Menu, X,
} from 'lucide-react';

const NAV = [
  { label: 'Overview', href: '/admin', icon: LayoutDashboard },
  { label: 'Products', href: '/admin/products', icon: Package },
  { label: 'Categories', href: '/admin/categories', icon: FolderTree },
  { label: 'Orders', href: '/admin/orders', icon: ShoppingCart },
  { label: 'Active Carts', href: '/admin/carts', icon: ShoppingBag },
  { label: 'Inventory', href: '/admin/inventory', icon: Warehouse },
  { label: 'Customers', href: '/admin/customers', icon: Users },
  { label: 'Coupons', href: '/admin/coupons', icon: Tag },
  { label: 'Enquiries', href: '/admin/enquiries', icon: MessageSquare },
  { label: 'Settings', href: '/admin/settings', icon: Settings },
];

export default function AdminShell({ name, role, children }: { name: string; role: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  const isActive = (href: string) => (href === '/admin' ? pathname === '/admin' : pathname.startsWith(href));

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
      <div className="flex items-center gap-3 border-b border-white/5 px-5 pb-5 pt-6">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#B8955A]/50 bg-[#681C2D] font-display text-lg font-bold text-[#CBA96E]">M</div>
        <div className="min-w-0">
          <div className="text-sm font-bold text-[#FAF7F0]">Admin Panel</div>
          <div className="text-[10.5px] text-white/40">Ajay Packers · Mirzapur</div>
        </div>
      </div>
      <nav className="flex-1 overflow-y-auto px-2.5 py-3" aria-label="Admin">
        <div className="px-2.5 pb-1 pt-2 text-[10px] font-bold uppercase tracking-[0.1em] text-white/25">Management</div>
        {NAV.map(({ label, href, icon: Icon }) => {
          const active = isActive(href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? 'page' : undefined}
              className={`mb-0.5 flex items-center gap-2.5 rounded-[10px] px-3 py-2.5 text-[13.5px] font-medium transition-colors duration-150 ${
                active ? 'bg-[#681C2D] text-[#FAF7F0] shadow-sm' : 'text-white/65 hover:bg-white/[0.07] hover:text-[#FAF7F0]'
              }`}
            >
              <Icon size={16} className={active ? 'text-[#CBA96E]' : 'opacity-70'} />
              {label}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-white/5 p-2.5">
        <div className="mb-1.5 flex items-center gap-2.5 rounded-[10px] bg-white/[0.04] px-3 py-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#681C2D] to-[#B8955A] text-xs font-bold text-white">
            {name.charAt(0).toUpperCase() || 'A'}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[12.5px] font-semibold text-[#FAF7F0]">{name}</div>
            <div className="text-[10.5px] capitalize text-white/40">{role === 'superadmin' ? 'Super Admin' : role}</div>
          </div>
        </div>
        <button
          type="button"
          onClick={signOut}
          disabled={signingOut}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-[12.5px] text-red-400/80 transition-colors hover:bg-red-500/10 hover:text-red-400 disabled:opacity-60"
        >
          <LogOut size={14} /> {signingOut ? 'Signing out…' : 'Sign Out'}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F4F1EA] text-[#24211F]" style={{ fontFamily: 'Inter, -apple-system, sans-serif' }}>
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 md:block">{sidebar}</aside>

      {/* Mobile top bar + drawer */}
      <div className="fixed inset-x-0 top-0 z-40 flex h-14 items-center justify-between bg-[#1A100D] px-4 md:hidden">
        <button type="button" onClick={() => setOpen(true)} aria-label="Open menu" className="rounded-lg p-2 text-[#FAF7F0] hover:bg-white/10">
          <Menu size={20} />
        </button>
        <span className="text-sm font-bold text-[#FAF7F0]">Mithai Box Wala · Admin</span>
        <span className="w-9" />
      </div>
      <div
        className={`fixed inset-0 z-50 md:hidden ${open ? 'pointer-events-auto' : 'pointer-events-none'}`}
        aria-hidden={!open}
      >
        <div
          onClick={() => setOpen(false)}
          className={`absolute inset-0 bg-black/55 transition-opacity duration-200 ${open ? 'opacity-100' : 'opacity-0'}`}
        />
        <div className={`absolute inset-y-0 left-0 w-64 transition-transform duration-300 ease-out will-change-transform ${open ? 'translate-x-0' : '-translate-x-full'}`}>
          <button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="absolute right-2 top-3 z-10 rounded-lg p-2 text-white/70 hover:bg-white/10">
            <X size={18} />
          </button>
          {sidebar}
        </div>
      </div>

      <main className="min-w-0 flex-1 overflow-x-hidden pt-14 md:pt-0">{children}</main>
    </div>
  );
}
