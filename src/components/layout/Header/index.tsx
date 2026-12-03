'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Search, ShoppingCart, Heart, User, X, ChevronDown, ArrowRight, LogOut, Loader2, Phone, MessageCircle } from 'lucide-react';
import { BUSINESS, CATEGORIES } from '@/lib/constants';
import { useCartStore } from '@/features/cart/store';
import { createClient } from '@/lib/supabase/client';

const NAV_LINKS = [
  { label: 'Home', href: '/' },
  { label: 'About Us', href: '/about' },
  { label: 'Products', href: '/products', dropdown: true },
  { label: 'Wholesale', href: '/wholesale' },
  { label: 'Corporate Gifting', href: '/corporate-gifting' },
  { label: 'Custom Packaging', href: '/custom-packaging' },
  { label: 'Contact', href: '/contact' },
] as const;

type Suggestion = { name: string; slug: string; basePrice?: number };

const iconBtn =
  'relative inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#24201F] transition-colors duration-200 hover:bg-[#681B2D]/[0.06] hover:text-[#681B2D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#681B2D]';

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const itemCount = useCartStore((s) => s.itemCount);

  const [scrolled, setScrolled] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [mega, setMega] = useState(false);
  const [mobileProducts, setMobileProducts] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Suggestion[]>([]);
  const [searching, setSearching] = useState(false);
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [mounted, setMounted] = useState(false);

  const megaTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const searchInput = useRef<HTMLInputElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const menuBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => setMounted(true), []);

  // Real auth state (the old header always said "Sign In", even when logged in).
  useEffect(() => {
    let supabase: ReturnType<typeof createClient> | null = null;
    try { supabase = createClient(); } catch { setSignedIn(false); return; }
    supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session)).catch(() => setSignedIn(false));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => setSignedIn(!!session));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close everything on navigation
  useEffect(() => { setDrawer(false); setMega(false); setSearchOpen(false); setQuery(''); }, [pathname]);

  // Drawer: lock scroll, Esc closes, Tab stays inside
  useEffect(() => {
    if (!drawer) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const first = drawerRef.current?.querySelector<HTMLElement>('a,button');
    first?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setDrawer(false); menuBtn.current?.focus(); return; }
      if (e.key !== 'Tab' || !drawerRef.current) return;
      const f = drawerRef.current.querySelectorAll<HTMLElement>('a[href],button:not([disabled])');
      if (!f.length) return;
      const a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [drawer]);

  // Search suggestions (debounced, cancels stale requests)
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) { setResults([]); setSearching(false); return; }
    setSearching(true);
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/search?q=${encodeURIComponent(q)}&limit=5`, { signal: ctrl.signal });
        const d = await r.json();
        setResults(d.success ? d.data?.suggestions ?? [] : []);
      } catch { /* aborted or offline */ } finally { if (!ctrl.signal.aborted) setSearching(false); }
    }, 250);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [query]);

  useEffect(() => { if (searchOpen) searchInput.current?.focus(); }, [searchOpen]);

  const openMega = useCallback(() => { clearTimeout(megaTimer.current); setMega(true); }, []);
  const closeMega = useCallback(() => { megaTimer.current = setTimeout(() => setMega(false), 140); }, []);

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`) || (href === '/products' && pathname.startsWith('/categories'));

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    setSearchOpen(false);
    router.push(`/products?search=${encodeURIComponent(q)}`);
  };

  const signOut = async () => {
    setDrawer(false);
    try { await fetch('/api/auth/logout', { method: 'POST' }); } catch { /* fall through */ }
    try { await createClient().auth.signOut(); } catch { /* noop */ }
    setSignedIn(false);
    router.push('/');
    router.refresh();
  };

  const accountHref = signedIn ? '/account' : '/auth/login';
  const accountLabel = signedIn ? 'Account' : 'Sign In';

  return (
    <>
      <header
        className={`sticky top-0 z-50 border-b bg-white/95 backdrop-blur-md transition-[box-shadow,border-color] duration-300 ${scrolled ? 'border-[#C6A46A]/40 shadow-[0_6px_24px_rgba(36,32,31,0.07)]' : 'border-[#EDE4D6]'}`}
      >
        <div className="mx-auto flex h-16 max-w-[1344px] items-center gap-4 px-4 sm:px-6 md:h-[72px] lg:px-8">
          {/* Logo */}
          <Link href="/" aria-label={`${BUSINESS.brand} — Home`} className="flex min-w-0 shrink items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/brand/logo-mark.webp" alt="" width={44} height={44} className="h-9 w-9 shrink-0 object-contain min-[400px]:h-10 min-[400px]:w-10 md:h-11 md:w-11" />
            <span className="leading-tight">
              <span className="block font-display text-[17px] font-bold tracking-tight text-[#681B2D] min-[400px]:text-[19px] md:text-[21px]">{BUSINESS.brand}</span>
              <span className="hidden whitespace-nowrap text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[#9A7A45] min-[400px]:block">by Ajay Packers · 40+ years</span>
            </span>
          </Link>

          {/* Desktop navigation (xl+) */}
          <nav aria-label="Main navigation" className="ml-auto hidden items-center xl:flex">
            <ul className="flex items-center gap-0.5">
              {NAV_LINKS.map((l) => {
                const active = isActive(l.href);
                const cls = `relative inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-200 hover:text-[#681B2D] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#681B2D] ${active ? 'text-[#681B2D]' : 'text-[#24201F]'}`;
                const bar = active && <span aria-hidden className="absolute inset-x-3 -bottom-0.5 h-0.5 rounded bg-gradient-to-r from-[#681B2D] to-[#C6A46A]" />;
                if ('dropdown' in l && l.dropdown) {
                  return (
                    <li key={l.href} className="relative" onMouseEnter={openMega} onMouseLeave={closeMega}>
                      <button
                        type="button"
                        aria-expanded={mega}
                        aria-haspopup="true"
                        aria-controls="products-menu"
                        onClick={() => setMega((m) => !m)}
                        onKeyDown={(e) => { if (e.key === 'Escape') setMega(false); }}
                        className={cls}
                      >
                        {l.label}
                        <ChevronDown size={14} aria-hidden className={`text-[#C6A46A] transition-transform duration-200 ${mega ? 'rotate-180' : ''}`} />
                        {bar}
                      </button>
                      <div
                        id="products-menu"
                        onKeyDown={(e) => { if (e.key === 'Escape') setMega(false); }}
                        className={`absolute left-1/2 top-full z-50 mt-2 w-[620px] -translate-x-1/2 origin-top rounded-2xl border border-[#EDE4D6] bg-white shadow-[0_20px_50px_rgba(36,32,31,0.14)] transition duration-200 ${mega ? 'visible translate-y-0 opacity-100' : 'invisible -translate-y-1 opacity-0'}`}
                      >
                        <div className="flex items-center justify-between border-b border-[#EDE4D6] bg-[#FAF7EF] px-5 py-3 rounded-t-2xl">
                          <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#9A7A45]">Packaging collections</span>
                          <Link href="/products" onClick={() => setMega(false)} className="inline-flex items-center gap-1 text-xs font-bold text-[#681B2D] hover:text-[#4A1020]">View all products <ArrowRight size={13} aria-hidden /></Link>
                        </div>
                        <ul className="grid grid-cols-2 gap-1 p-3 lg:grid-cols-3">
                          {CATEGORIES.map((c) => (
                            <li key={c.slug}>
                              <Link href={`/categories/${c.slug}`} onClick={() => setMega(false)} className="block rounded-lg px-3 py-2.5 text-[13px] font-medium text-[#24201F] transition-colors hover:bg-[#FAF7EF] hover:text-[#681B2D]">{c.name}</Link>
                            </li>
                          ))}
                        </ul>
                        <div className="flex items-center justify-between rounded-b-2xl border-t border-[#EDE4D6] bg-[#FAF7EF] px-5 py-3 text-xs font-semibold text-[#681B2D]">
                          <Link href="/wholesale" onClick={() => setMega(false)} className="hover:underline">Wholesale supply →</Link>
                          <Link href="/custom-packaging" onClick={() => setMega(false)} className="hover:underline">Custom logo print →</Link>
                          <Link href="/categories/gift-hampers" onClick={() => setMega(false)} className="hover:underline">Festive hampers →</Link>
                        </div>
                      </div>
                    </li>
                  );
                }
                return (
                  <li key={l.href}>
                    <Link href={l.href} aria-current={active ? 'page' : undefined} className={cls}>{l.label}{bar}</Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* Actions */}
          <div className="ml-auto flex items-center gap-1 xl:ml-3">
            <button type="button" aria-label="Search products" aria-expanded={searchOpen} onClick={() => setSearchOpen((o) => !o)} className={iconBtn}><Search size={20} aria-hidden /></button>
            <Link href="/account/wishlist" aria-label="Wishlist" className={`${iconBtn} max-sm:hidden`}><Heart size={20} aria-hidden /></Link>
            <Link
              href={accountHref}
              aria-label={signedIn ? 'My account' : 'Sign in or create an account'}
              className={`inline-flex h-10 items-center gap-2 rounded-lg border border-[#EDE4D6] bg-[#FAF7EF] px-3 text-sm font-semibold text-[#24201F] transition-colors hover:border-[#C6A46A] hover:text-[#681B2D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#681B2D] ${signedIn === null ? 'opacity-70' : ''}`}
            >
              <User size={18} aria-hidden className="text-[#681B2D]" />
              <span className="hidden whitespace-nowrap md:inline">{accountLabel}</span>
            </Link>
            <Link href="/cart" aria-label={`Shopping cart${mounted && itemCount ? `, ${itemCount} items` : ''}`} className={iconBtn}>
              <ShoppingCart size={20} aria-hidden />
              {mounted && itemCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#681B2D] px-1 text-[10px] font-bold text-white ring-2 ring-white">{itemCount > 99 ? '99+' : itemCount}</span>
              )}
            </Link>
            <button ref={menuBtn} type="button" aria-label={drawer ? 'Close menu' : 'Open menu'} aria-expanded={drawer} aria-controls="mobile-menu" onClick={() => setDrawer((d) => !d)} className={`${iconBtn} xl:hidden`}>
              <span aria-hidden className="relative block h-[14px] w-[22px]">
                <span className={`absolute left-0 h-[2px] w-full rounded bg-current transition-all duration-300 ease-out ${drawer ? 'top-[6px] rotate-45' : 'top-0'}`} />
                <span className={`absolute left-0 top-[6px] h-[2px] rounded bg-current transition-all duration-300 ease-out ${drawer ? 'w-0 opacity-0' : 'w-[15px] opacity-100'}`} />
                <span className={`absolute left-0 h-[2px] w-full rounded bg-current transition-all duration-300 ease-out ${drawer ? 'top-[6px] -rotate-45' : 'top-[12px]'}`} />
              </span>
            </button>
          </div>
        </div>

        {/* Search panel */}
        <div className={`border-t border-[#EDE4D6] bg-white transition-[grid-template-rows,opacity] duration-200 ${searchOpen ? 'block' : 'hidden'}`}>
          <div className="mx-auto max-w-3xl px-4 py-4 sm:px-6">
            <form onSubmit={submitSearch} role="search" className="flex gap-2">
              <label htmlFor="header-search-input" className="sr-only">Search products</label>
              <input
                id="header-search-input"
                ref={searchInput}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Escape') setSearchOpen(false); }}
                maxLength={80}
                autoComplete="off"
                placeholder="Search mithai boxes, dry fruit boxes…"
                className="h-11 min-w-0 flex-1 rounded-lg border border-[#EDE4D6] bg-white px-4 text-sm text-[#24201F] outline-none transition focus:border-[#681B2D] focus:ring-2 focus:ring-[#681B2D]/15"
              />
              <button type="submit" className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#681B2D] px-5 text-sm font-semibold text-white transition hover:bg-[#4A1020] active:scale-[0.98]">
                {searching ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Search size={16} aria-hidden />}<span className="hidden sm:inline">Search</span>
              </button>
            </form>
            {results.length > 0 && (
              <ul className="mt-3 divide-y divide-[#EDE4D6] rounded-lg border border-[#EDE4D6]" aria-label="Suggestions">
                {results.map((r) => (
                  <li key={r.slug}>
                    <Link href={`/products/${r.slug}`} onClick={() => setSearchOpen(false)} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm text-[#24201F] hover:bg-[#FAF7EF]">
                      <span className="truncate">{r.name}</span>
                      {typeof r.basePrice === 'number' && <span className="shrink-0 text-xs font-semibold text-[#9A7A45]">from ₹{r.basePrice.toLocaleString('en-IN')}</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {query.trim().length >= 2 && !searching && results.length === 0 && <p className="mt-3 text-sm text-[#77716D]">No quick matches — press Search to see all results.</p>}
          </div>
        </div>
      </header>

      {/* Mobile / tablet drawer */}
      <div className={`fixed inset-0 z-[60] overflow-hidden xl:hidden ${drawer ? 'visible' : 'invisible pointer-events-none delay-300 [transition-property:visibility]'}`} aria-hidden={!drawer}>
        <div onClick={() => setDrawer(false)} className={`absolute inset-0 bg-[#24201F]/55 backdrop-blur-[2px] transition-opacity duration-300 ${drawer ? 'opacity-100' : 'opacity-0'}`} />
        <div
          id="mobile-menu"
          ref={drawerRef}
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
          className={`absolute right-0 top-0 flex h-full w-[min(88vw,380px)] flex-col bg-white shadow-2xl transition-transform duration-300 ease-out motion-reduce:transition-none ${drawer ? 'translate-x-0' : 'translate-x-full'}`}
        >
          <div className="flex h-16 shrink-0 items-center justify-between border-b border-[#EDE4D6] px-4">
            <span className="flex items-center gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/brand/logo-mark.webp" alt="" width={36} height={36} className="h-9 w-9 object-contain" />
              <span className="font-display text-lg font-bold text-[#681B2D]">{BUSINESS.brand}</span>
            </span>
            <button type="button" onClick={() => setDrawer(false)} aria-label="Close menu" className={iconBtn}><X size={22} aria-hidden /></button>
          </div>
          <nav aria-label="Mobile navigation" className="flex-1 overflow-y-auto px-2 py-3">
            <ul>
              {NAV_LINKS.map((l, idx) => {
                const active = isActive(l.href);
                const stagger = { transitionDelay: drawer ? `${80 + idx * 40}ms` : '0ms' } as React.CSSProperties;
                const itemCls = `transition-all duration-300 ease-out motion-reduce:transition-none ${drawer ? 'translate-x-0 opacity-100' : 'translate-x-4 opacity-0'}`;
                if ('dropdown' in l && l.dropdown) {
                  return (
                    <li key={l.href} style={stagger} className={itemCls}>
                      <button type="button" aria-expanded={mobileProducts} onClick={() => setMobileProducts((v) => !v)} className={`flex w-full items-center justify-between rounded-lg px-4 py-3.5 text-[15px] font-medium ${active ? 'text-[#681B2D]' : 'text-[#24201F]'} hover:bg-[#FAF7EF]`}>
                        {l.label}<ChevronDown size={18} aria-hidden className={`text-[#C6A46A] transition-transform ${mobileProducts ? 'rotate-180' : ''}`} />
                      </button>
                      {mobileProducts && (
                        <ul className="mb-1 ml-3 border-l border-[#EDE4D6] pl-2">
                          <li><Link href="/products" className="block rounded-lg px-4 py-3 text-sm font-semibold text-[#681B2D] hover:bg-[#FAF7EF]">All products</Link></li>
                          {CATEGORIES.map((c) => (
                            <li key={c.slug}><Link href={`/categories/${c.slug}`} className="block rounded-lg px-4 py-3 text-sm text-[#24201F] hover:bg-[#FAF7EF]">{c.name}</Link></li>
                          ))}
                        </ul>
                      )}
                    </li>
                  );
                }
                return (
                  <li key={l.href} style={stagger} className={itemCls}>
                    <Link href={l.href} aria-current={active ? 'page' : undefined} className={`block rounded-lg px-4 py-3.5 text-[15px] font-medium hover:bg-[#FAF7EF] ${active ? 'bg-[#FAF7EF] text-[#681B2D]' : 'text-[#24201F]'}`}>{l.label}</Link>
                  </li>
                );
              })}
              <li className="sm:hidden"><Link href="/account/wishlist" className="block rounded-lg px-4 py-3.5 text-[15px] font-medium text-[#24201F] hover:bg-[#FAF7EF]">Wishlist</Link></li>
            </ul>
          </nav>
          <div className="shrink-0 space-y-2 border-t border-[#EDE4D6] p-4">
            <div className="grid grid-cols-2 gap-2">
              <a href={`tel:${BUSINESS.phones[0].tel}`} className="flex h-11 items-center justify-center gap-1.5 rounded-lg border border-[#C6A46A]/50 bg-[#FAF7EF] text-sm font-semibold text-[#681B2D] hover:bg-[#F3ECDD]"><Phone size={15} aria-hidden />Call us</a>
              <a href={`https://wa.me/${BUSINESS.phones[0].wa}`} target="_blank" rel="noopener noreferrer" className="flex h-11 items-center justify-center gap-1.5 rounded-lg border border-[#C6A46A]/50 bg-[#FAF7EF] text-sm font-semibold text-[#681B2D] hover:bg-[#F3ECDD]"><MessageCircle size={15} aria-hidden />WhatsApp</a>
            </div>
            <Link href="/wholesale" className="flex h-11 items-center justify-center rounded-lg bg-[#681B2D] text-sm font-bold text-white hover:bg-[#4A1020]">Request Bulk Quote</Link>
            {signedIn ? (
              <div className="grid grid-cols-2 gap-2">
                <Link href="/account" className="flex h-11 items-center justify-center rounded-lg border border-[#EDE4D6] text-sm font-semibold text-[#24201F] hover:bg-[#FAF7EF]">My account</Link>
                <button type="button" onClick={signOut} className="flex h-11 items-center justify-center gap-1.5 rounded-lg border border-rose-200 text-sm font-semibold text-rose-700 hover:bg-rose-50"><LogOut size={15} aria-hidden /> Sign out</button>
              </div>
            ) : (
              <Link href="/auth/login" className="flex h-11 items-center justify-center rounded-lg border border-[#EDE4D6] text-sm font-semibold text-[#24201F] hover:bg-[#FAF7EF]">Sign in / Create account</Link>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
