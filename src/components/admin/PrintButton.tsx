'use client';

import { Printer } from 'lucide-react';

export default function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded bg-[#681C2D] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#8B2B3F]">
      <Printer size={13} /> Print
    </button>
  );
}
