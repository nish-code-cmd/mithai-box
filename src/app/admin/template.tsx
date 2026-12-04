/** Remounts on every admin navigation so each page eases in and its sections stagger (shell and sidebar stay put). */
export default function AdminTemplate({ children }: { children: React.ReactNode }) {
  return <div className="adm-enter">{children}</div>;
}
