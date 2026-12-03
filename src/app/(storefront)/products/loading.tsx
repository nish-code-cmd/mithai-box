export default function ProductsLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8" aria-busy="true" aria-label="Loading products">
      <div className="skeleton mb-3 h-9 w-64" />
      <div className="skeleton mb-8 h-4 w-96 max-w-full" />
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[260px_1fr]">
        <div className="hidden space-y-4 lg:block">
          {Array.from({ length: 5 }).map((_, i) => <div key={i} className="skeleton h-10 w-full" />)}
        </div>
        <div className="grid grid-cols-2 gap-4 sm:gap-6 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="overflow-hidden rounded-2xl border border-[#EDE4D6] bg-white">
              <div className="skeleton rounded-none" style={{ aspectRatio: '4/3' }} />
              <div className="space-y-2 p-4"><div className="skeleton h-4 w-3/4" /><div className="skeleton h-3 w-1/2" /><div className="skeleton h-9 w-full" /></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
