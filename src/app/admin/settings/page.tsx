import React from 'react';
import { BUSINESS } from '@/lib/constants';
import CommerceRulesForm from '@/components/admin/CommerceRulesForm';
import SiteContentForm from '@/components/admin/SiteContentForm';
import { getSiteContentRaw } from '@/lib/site-content';
import { Building2, Truck } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function AdminSettingsPage() {
  return (
    <div className="p-4 sm:p-6 lg:p-10 space-y-6 sm:space-y-8 max-w-5xl mx-auto w-full">
      <div>
        <h1 className="font-display text-3xl font-bold text-[#24211F]">Website Settings</h1>
        <p className="text-xs text-stone-500 mt-1">
          Edit the tagline, announcement bar, contact details and social links. Changes go live on the website straight away.
        </p>
      </div>

      {/* Editable site content: tagline, announcements, contact details, social links */}
      <SiteContentForm initial={await getSiteContentRaw()} />

      {/* Fixed legal identity */}
      <div className="bg-white border border-[#EDE4D6] rounded-2xl p-4 sm:p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-3 pb-4 border-b border-[#EDE4D6]">
          <Building2 className="text-[#681C2D]" size={22} />
          <div>
            <h2 className="font-display text-lg font-bold text-[#24211F]">Business identity</h2>
            <p className="text-xs text-stone-500">Legal names used on invoices and in the footer. Ask the developer if these must change.</p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-stone-700">
          <div><span className="block text-stone-500 font-semibold mb-1">Customer-facing brand</span><p className="text-sm font-bold text-stone-900">{BUSINESS.brand}</p></div>
          <div><span className="block text-stone-500 font-semibold mb-1">Manufacturing business</span><p className="text-sm font-bold text-stone-900">{BUSINESS.manufacturer}</p></div>
          <div><span className="block text-stone-500 font-semibold mb-1">Authorized representatives</span><p className="text-sm font-bold text-stone-900">{BUSINESS.representatives.join(' & ')}</p></div>
        </div>
      </div>

      {/* Operational Rules */}
      <div className="bg-white border border-[#EDE4D6] rounded-2xl p-4 sm:p-6 shadow-sm space-y-6">
        <div className="flex items-center gap-3 pb-4 border-b border-[#EDE4D6]">
          <Truck className="text-[#681C2D]" size={22} />
          <div>
            <h2 className="font-display text-lg font-bold text-[#24211F]">
              Operational Rules & Policies
            </h2>
            <p className="text-xs text-stone-500">Dispatch timelines and billing rules</p>
          </div>
        </div>

        <CommerceRulesForm />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs text-stone-700">
          <div className="p-4 bg-[#FAF7F0] rounded-xl border border-[#EDE4D6]">
            <p className="font-bold text-[#681C2D] mb-1">100% Advance Payment Policy</p>
            <p className="text-stone-600">
              Orders are moved to production/dispatch solely upon verified payment capture via Razorpay.
            </p>
          </div>

          <div className="p-4 bg-[#FAF7F0] rounded-xl border border-[#EDE4D6]">
            <p className="font-bold text-[#681C2D] mb-1">Dispatch Schedule</p>
            <p className="text-stone-600">
              Standard turnaround: 2 business days. Orders placed Friday dispatch on Monday.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
