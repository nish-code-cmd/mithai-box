import Link from 'next/link';
import { BUSINESS } from '@/lib/constants';

/** Shared centred card for the secondary auth pages (forgot / reset password). */
export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-[calc(100vh-8rem)] items-center justify-center bg-[#FAF7EF] px-4 py-12">
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:radial-gradient(#B8955A_1px,transparent_1px)] [background-size:26px_26px]" />
      <div className="relative w-full max-w-md rounded-2xl border border-[#EDE4D6] bg-white p-7 shadow-[0_18px_50px_rgba(36,32,31,0.10)] sm:p-10">
        <div className="mb-6 flex flex-col items-center text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/brand/logo-mark.webp" alt="" width={52} height={52} className="h-13 w-13 object-contain" />
          <Link href="/" className="mt-2 font-display text-lg font-bold text-[#681B2D]">{BUSINESS.brand}</Link>
        </div>
        {children}
      </div>
    </div>
  );
}
