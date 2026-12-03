/** Instant skeleton while a storefront page streams in: no blank flash between routes. */
export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl animate-pulse px-4 py-10 sm:px-6 lg:px-8" aria-busy="true" aria-label="Loading">
      <div className="h-3 w-40 rounded bg-[#EDE4D6]" />
      <div className="mt-5 h-9 w-72 rounded bg-[#EDE4D6]" />
      <div className="mt-3 h-4 w-96 max-w-full rounded bg-[#EDE4D6]/70" />
      <div className="mt-10 grid grid-cols-2 gap-5 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="overflow-hidden rounded-2xl border border-[#EDE4D6] bg-white">
            <div className="aspect-[4/3] bg-[#F3EEE3]" />
            <div className="space-y-2.5 p-4"><div className="h-3 w-20 rounded bg-[#EDE4D6]" /><div className="h-4 w-4/5 rounded bg-[#EDE4D6]" /><div className="h-5 w-16 rounded bg-[#EDE4D6]" /></div>
          </div>
        ))}
      </div>
    </div>
  );
}
