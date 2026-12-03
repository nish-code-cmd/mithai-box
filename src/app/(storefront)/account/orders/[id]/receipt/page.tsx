import React from 'react';
import { redirect, notFound } from 'next/navigation';
import { getCustomerSession } from '@/lib/auth/session';
import { getAdminClient } from '@/lib/supabase/admin';
import { BUSINESS } from '@/lib/constants';
import PrintButton from '@/components/admin/PrintButton';

export const dynamic = 'force-dynamic';

const inr = (n: unknown) => `₹${Number(n ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default async function ReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getCustomerSession();
  if (!session) redirect(`/auth/login?returnUrl=/account/orders/${id}/receipt`);

  const { data: order } = await getAdminClient()
    .from('orders')
    .select('*, order_items(*)')
    .eq('id', id)
    .eq('user_id', session.user.id || session.user._id)
    .maybeSingle();
  if (!order || order.payment_status !== 'paid') notFound();

  const addr = (order.shipping_address ?? {}) as Record<string, any>;
  const taxable = Number(order.subtotal) - Number(order.discount);

  return (
    <div className="mx-auto max-w-3xl bg-white p-8 text-[13px] text-[#24211F]">
      <style>{`@media print { .no-print { display: none !important; } header, footer, nav { display: none !important; } }`}</style>
      <div className="no-print mb-6 flex justify-end"><PrintButton /></div>
      <div className="flex items-start justify-between border-b-2 border-[#681C2D] pb-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#681C2D]">{BUSINESS.brand}</h1>
          <p className="text-xs text-stone-600">{BUSINESS.manufacturer} · {BUSINESS.address.full}</p>
          <p className="text-xs text-stone-600">GSTIN {BUSINESS.gstin}</p>
        </div>
        <div className="text-right">
          <p className="text-lg font-bold uppercase">Payment Receipt</p>
          <p className="font-mono text-xs">#{order.order_number}</p>
          <p className="text-xs text-stone-600">{new Date(order.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
        </div>
      </div>
      <div className="py-4 text-xs">
        <p className="mb-1 font-bold uppercase text-stone-500">Billed / shipped to</p>
        <p className="font-semibold">{addr.fullName || addr.name || addr.contact?.name || 'Customer'}</p>
        <p>{addr.addressLine1 || addr.line1 || ''}{addr.addressLine2 || addr.line2 ? `, ${addr.addressLine2 || addr.line2}` : ''}</p>
        <p>{[addr.city, addr.state].filter(Boolean).join(', ')} {addr.pincode ? `– ${addr.pincode}` : ''}</p>
      </div>
      <table className="w-full border-collapse text-xs">
        <thead><tr className="border-y border-[#681C2D] bg-[#FAF7F0] text-left"><th className="p-2">Item</th><th className="p-2 text-right">Qty</th><th className="p-2 text-right">Rate</th><th className="p-2 text-right">GST</th><th className="p-2 text-right">Amount</th></tr></thead>
        <tbody>
          {(order.order_items ?? []).map((it: any) => (
            <tr key={it.id} className="border-b border-stone-200">
              <td className="p-2">{it.product_name}<div className="font-mono text-[10px] text-stone-400">{it.product_sku}</div></td>
              <td className="p-2 text-right">{it.quantity}</td><td className="p-2 text-right">{inr(it.unit_price)}</td><td className="p-2 text-right">{it.gst_percent ?? 12}%</td><td className="p-2 text-right">{inr(it.total_price)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <dl className="ml-auto mt-4 w-64 space-y-1 text-xs">
        <div className="flex justify-between"><dt>Subtotal</dt><dd>{inr(order.subtotal)}</dd></div>
        {Number(order.discount) > 0 && <div className="flex justify-between"><dt>Discount</dt><dd>−{inr(order.discount)}</dd></div>}
        <div className="flex justify-between"><dt>Taxable value</dt><dd>{inr(taxable)}</dd></div>
        <div className="flex justify-between"><dt>GST</dt><dd>{inr(order.gst_amount)}</dd></div>
        <div className="flex justify-between"><dt>Shipping</dt><dd>{Number(order.shipping_charge) ? inr(order.shipping_charge) : 'Free'}</dd></div>
        <div className="flex justify-between border-t-2 border-[#681C2D] pt-1.5 text-sm font-bold"><dt>Total paid</dt><dd>{inr(order.grand_total)}</dd></div>
      </dl>
      <p className="mt-10 text-center text-[10px] text-stone-500">Computer-generated receipt. Thank you for choosing {BUSINESS.brand}.</p>
    </div>
  );
}
