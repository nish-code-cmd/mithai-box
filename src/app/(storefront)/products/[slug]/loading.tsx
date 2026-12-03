export default function ProductLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8" aria-busy="true" aria-label="Loading product">
      <div className="skeleton mb-6 h-4 w-72 max-w-full" />
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
        <div>
          <div className="skeleton w-full" style={{ aspectRatio: '1/1' }} />
          <div className="mt-3 grid grid-cols-4 gap-3">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton aspect-square" />)}</div>
        </div>
        <div className="space-y-4">
          <div className="skeleton h-9 w-4/5" /><div className="skeleton h-5 w-1/3" /><div className="skeleton h-24 w-full" />
          <div className="skeleton h-40 w-full" /><div className="skeleton h-12 w-full" />
        </div>
      </div>
    </div>
  );
}
