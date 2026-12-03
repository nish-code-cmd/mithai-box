export default function AccountLoading() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8" aria-busy="true" aria-label="Loading your account">
      <div className="skeleton mb-8 h-9 w-56" />
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="skeleton h-40" /><div className="skeleton h-40" /><div className="skeleton h-40" />
      </div>
      <div className="skeleton mt-8 h-64 w-full" />
    </div>
  );
}
