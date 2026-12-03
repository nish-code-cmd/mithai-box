/** Remounts on every navigation so each page eases in (the layout, header and footer stay put). */
export default function StorefrontTemplate({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
