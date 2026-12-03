export default function AdminLoading() {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 p-5 sm:p-8" aria-busy="true" aria-label="Loading">
      <div className="skeleton h-9 w-72" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton h-[104px]" />)}
      </div>
      <div className="skeleton h-72 w-full" />
    </div>
  );
}
