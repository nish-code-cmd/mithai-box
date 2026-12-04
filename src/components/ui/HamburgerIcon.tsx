/**
 * Menu button glyph used by every hamburger (storefront header + admin top bar).
 *
 * The three bars never change size or position: only `transform` and `opacity` animate (see `.hb` in globals.css),
 * so the morph runs on the compositor with no layout work. The earlier version animated `top`/`width` together with
 * `rotate`, which wobbled and dropped frames on phones.
 */
export default function HamburgerIcon({ open, className = '' }: { open: boolean; className?: string }) {
  return (
    <span aria-hidden="true" data-open={open} className={`hb ${className}`}>
      <i />
      <i />
      <i />
    </span>
  );
}
