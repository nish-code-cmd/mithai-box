import React from 'react';
import { notFound } from 'next/navigation';
import { getAdminClient } from '@/lib/supabase/admin';
import { BUSINESS } from '@/lib/constants';
import PrintButton from '@/components/admin/PrintButton';

export const dynamic = 'force-dynamic';

const inr = (n: unknown) => `₹${Number(n ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default async function InvoicePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ view?: string }> }) {
  const { id } = await params;
  const { view } = await searchParams;
  const packing = view === 'packing';

  const { data: order } = await getAdminClient()
    .from('orders')
    .select('*, order_items(*), profiles(name, email, phone)')
    .eq('id', id)
    .maybeSingle();
  if (!order) notFound();

  const addr = (order.shipping_address ?? {}) as Record<string, any>;
  const contact = addr.contact ?? {};
  const cust = order.profiles ?? {};
  const items = order.order_items ?? [];
  const taxable = Number(order.subtotal) - Number(order.discount);

  return (
    <div className="mx-auto max-w-3xl bg-white p-8 text-[13px] text-[#24211F] print:p-0">
      <style>{`@media print { .no-print { display: none !important; } body { background: #fff !important; } aside, header { display: none !important; } }`}</style>
      <div className="no-print mb-6 flex items-center justify-between gap-3">
        <div className="flex gap-2 text-xs">
          <a href={`?view=invoice`} className={`rounded px-3 py-1.5 font-semibold ${!packing ? 'bg-[#681C2D] text-white' : 'bg-stone-100'}`}>Tax invoice</a>
          <a href={`?view=packing`} className={`rounded px-3 py-1.5 font-semibold ${packing ? 'bg-[#681C2D] text-white' : 'bg-stone-100'}`}>Packing slip</a>
        </div>
        <PrintButton />
      </div>

      <div className="flex items-start justify-between border-b-2 border-[#681C2D] pb-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#681C2D]">{BUSINESS.brand}</h1>
          <p className="text-xs text-stone-600">{BUSINESS.manufacturer} · {BUSINESS.address.full}</p>
          <p className="text-xs text-stone-600">GSTIN {BUSINESS.gstin} · {BUSINESS.email}</p>
        </div>
        <div className="text-right">
          <p className="text-lg font-bold uppercase tracking-wide">{packing ? 'Packing Slip' : 'Tax Invoice'}</p>
          <p className="font-mono text-xs">#{order.order_number}</p>
          <p className="text-xs text-stone-600">{new Date(order.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6 py-4 text-xs">
        <div>
          <p className="mb-1 font-bold uppercase text-stone-500">Ship to</p>
          <p className="font-semibold">{cust.name || contact.name || addr.fullName || 'Customer'}</p>
          <p>{addr.addressLine1 || addr.line1 || addr.address || ''}</p>
          {(addr.addressLine2 || addr.line2) && <p>{addr.addressLine2 || addr.line2}</p>}
          <p>{[addr.city, addr.state].filter(Boolean).join(', ')} {addr.pincode ? `– ${addr.pincode}` : ''}</p>
          <p>{cust.phone || contact.phone || addr.phone || ''}</p>
        </div>
        <div>
          <p className="mb-1 font-bold uppercase text-stone-500">Dispatch</p>
          <p>Courier: {order.courier_name || '—'}</p>
          <p>Tracking / LR: <span className="font-mono">{order.tracking_number || '—'}</span></p>
          <p>Payment: <span className="uppercase">{order.payment_status}</span></p>
        </div>
      </div>

      <table className="w-full border-collapse text-xs">
        <thead>
          <tr className="border-y border-[#681C2D] bg-[#FAF7F0] text-left">
            <th className="p-2">#</th><th className="p-2">Item</th><th className="p-2">SKU</th>
            <th className="p-2 text-right">Qty</th>
            {!packing && <><th className="p-2 text-right">Rate</th><th className="p-2 text-right">GST</th><th className="p-2 text-right">Amount</th></>}
          </tr>
        </thead>
        <tbody>
          {items.map((it: any, i: number) => (
            <tr key={it.id} className="border-b border-stone-200">
              <td className="p-2">{i + 1}</td><td className="p-2">{it.product_name}</td><td className="p-2 font-mono">{it.product_sku || '—'}</td>
              <td className="p-2 text-right">{it.quantity}</td>
              {!packing && <><td className="p-2 text-right">{inr(it.unit_price)}</td><td className="p-2 text-right">{it.gst_percent ?? 12}%</td><td className="p-2 text-right">{inr(it.total_price)}</td></>}
            </tr>
          ))}
        </tbody>
      </table>

      {!packing && (
        <dl className="ml-auto mt-4 w-64 space-y-1 text-xs">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{inr(order.subtotal)}</dd></div>
          {Number(order.discount) > 0 && <div className="flex justify-between"><dt>Discount {order.coupon_code ? `(${order.coupon_code})` : ''}</dt><dd>−{inr(order.discount)}</dd></div>}
          <div className="flex justify-between"><dt>Taxable value</dt><dd>{inr(taxable)}</dd></div>
          <div className="flex justify-between"><dt>GST</dt><dd>{inr(order.gst_amount)}</dd></div>
          <div className="flex justify-between"><dt>Shipping</dt><dd>{Number(order.shipping_charge) ? inr(order.shipping_charge) : 'Free'}</dd></div>
          <div className="flex justify-between border-t-2 border-[#681C2D] pt-1.5 text-sm font-bold"><dt>Grand total</dt><dd>{inr(order.grand_total)}</dd></div>
        </dl>
      )}
      {packing && (
        <div className="mt-8 grid grid-cols-2 gap-6 text-xs">
          <div className="h-20 rounded border border-dashed border-stone-400 p-2 text-stone-500">Packed by / checked by</div>
          <div className="h-20 rounded border border-dashed border-stone-400 p-2 text-stone-500">Notes: {order.admin_notes || ''}</div>
        </div>
      )}
      <p className="mt-10 text-center text-[10px] text-stone-500">This is a computer-generated document. Thank you for choosing {BUSINESS.brand}.</p>
    </div>
  );
}
