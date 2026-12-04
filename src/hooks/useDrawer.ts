'use client';

import { useEffect, useRef, type RefObject } from 'react';

/**
 * Shared behaviour for slide-in menus: locks page scroll without a layout jump, closes on Escape, keeps Tab
 * inside the panel and returns focus to the button that opened it. Used by the storefront and admin menus.
 */
export function useDrawer(open: boolean, onClose: () => void, panelRef: RefObject<HTMLElement | null>, returnFocusRef?: RefObject<HTMLElement | null>) {
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; });
  const wasOpen = useRef(false);

  // Scroll lock: reserve the scrollbar's width so the page does not shift sideways on desktop browsers.
  useEffect(() => {
    if (!open) return;
    const html = document.documentElement;
    const body = document.body;
    const gutter = window.innerWidth - html.clientWidth;
    const prev = { overflow: html.style.overflow, pr: body.style.paddingRight, ob: html.style.overscrollBehavior };
    html.style.overflow = 'hidden';
    html.style.overscrollBehavior = 'none';
    if (gutter > 0) body.style.paddingRight = `${gutter}px`;
    return () => {
      html.style.overflow = prev.overflow;
      html.style.overscrollBehavior = prev.ob;
      body.style.paddingRight = prev.pr;
    };
  }, [open]);

  useEffect(() => {
    if (!open) {
      if (wasOpen.current) returnFocusRef?.current?.focus({ preventScroll: true });
      wasOpen.current = false;
      return;
    }
    wasOpen.current = true;
    const focusables = () =>
      Array.from(panelRef.current?.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input,select,textarea,[tabindex]:not([tabindex="-1"])') ?? []).filter((el) => !el.closest('[inert]'));
    // Wait one frame so the panel is visible before focusing (focusing a hidden element is ignored). Focus lands on
    // the panel itself, so no link shows a focus ring on open; the first Tab then reaches the first link.
    const raf = requestAnimationFrame(() => (panelRef.current ?? focusables()[0])?.focus({ preventScroll: true }));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { closeRef.current(); return; }
      if (e.key !== 'Tab') return;
      const f = focusables();
      if (!f.length) return;
      const a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => { cancelAnimationFrame(raf); document.removeEventListener('keydown', onKey); };
  }, [open, panelRef, returnFocusRef]);
}
