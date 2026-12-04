'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Truck, CheckCircle2, AlertCircle, MapPin, Printer, ExternalLink } from 'lucide-react';
import { ORDER_STATUS_LABELS, ORDER_STATUS_COLORS } from '@/lib/constants';
import { isValidOrderStatusTransition } from '@/lib/pricing';

const inr = (n: unknown) => `₹${Number(n ?? 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const ALL = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'refunded'] as const;

export default function AdminOrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [newStatus, setNewStatus] = useState('');
  const [courier, setCourier] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [trackingUrl, setTrackingUrl] = useState('');
  const [notes, setNotes] = useState('');

  const fetchOrder = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/orders/${id}`);
      const data = await res.json();
      if (data.success && data.data) {
        const o = data.data;
        setOrder(o);
        setNewStatus(o.status);
        setCourier(o.courier_name ?? '');
        setTrackingNumber(o.tracking_number ?? '');
        setTrackingUrl(o.tracking_url ?? '');
        setNotes(o.admin_notes ?? '');
      } else setOrder(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { fetchOrder(); }, [fetchOrder]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setUpdating(true); setError(''); setSuccess('');
    try {
      const res = await fetch(`/api/admin/orders/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(newStatus !== order.status ? { status: newStatus } : {}),
          courier_name: courier,
          tracking_number: trackingNumber,
          tracking_url: trackingUrl,
          admin_notes: notes,
        }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error || 'Failed to update order');
      setSuccess('Order updated.');
      await fetchOrder();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setUpdating(false);
    }
  }

  async function cancelOrder() {
    const reason = window.prompt('Cancel this order? Stock will be restored if it was paid.\nEnter a reason (optional):');
    if (reason === null) return;
    setUpdating(true); setError(''); setSuccess('');
    try {
      const res = await fetch(`/api/admin/orders/${id}/cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error || 'Failed to cancel order');
      setSuccess('Order cancelled.');
      await fetchOrder();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setUpdating(false);
    }
  }

  if (loading) return <div className="p-10 text-center text-xs text-stone-500">Loading order details…</div>;
  if (!order) return <div className="p-10 text-center text-sm text-rose-600">Order not found.</div>;

  const addr = (order.shipping_address ?? {}) as Record<string, any>;
  const contact = addr.contact ?? {};
  const cust = order.profiles ?? {};
  const options = ALL.filter((s) => s === order.status || isValidOrderStatusTransition(order.status, s));
  const canCancel = isValidOrderStatusTransition(order.status, 'cancelled');
  const needsDispatch = newStatus === 'shipped' || order.status === 'shipped' || order.status === 'delivered';

  return (
    <div className="mx-auto w-full max-w-5xl space-y-5 p-4 sm:space-y-6 sm:p-6 lg:p-10">
      <Link href="/admin/orders" className="inline-flex items-center gap-1.5 text-xs text-stone-600 hover:text-[#681C2D]">
        <ArrowLeft size={14} /> Back to Orders
      </Link>

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#B8955A]">Order Management</span>
          <h1 className="font-mono text-2xl font-bold text-[#681C2D]">#{order.order_number}</h1>
          <p className="mt-0.5 text-xs text-stone-500">Placed {new Date(order.created_at).toLocaleString('en-IN')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className={`rounded-full px-3 py-1 text-xs font-bold ${ORDER_STATUS_COLORS[order.status] || 'bg-stone-100'}`}>{ORDER_STATUS_LABELS[order.status] || order.status}</span>
          <span className={`rounded-full px-3 py-1 text-xs font-bold uppercase ${order.payment_status === 'paid' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>{order.payment_status}</span>
          <Link href={`/admin/orders/${id}/invoice`} target="_blank" className="inline-flex items-center gap-1.5 rounded border border-[#EDE4D6] bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-[#FAF7F0]">
            <Printer size={13} /> Invoice / Packing slip
          </Link>
          {canCancel && (
            <button onClick={cancelOrder} disabled={updating} className="rounded border border-rose-300 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50">
              Cancel Order
            </button>
          )}
        </div>
      </div>

      {error && <div role="alert" className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800"><AlertCircle size={16} className="shrink-0" />{error}</div>}
      {success && <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-800"><CheckCircle2 size={16} className="shrink-0" />{success}</div>}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <div className="space-y-4 rounded-2xl border border-[#EDE4D6] bg-white p-5 shadow-sm">
            <h2 className="font-display text-lg font-bold text-[#24211F]">Ordered items</h2>
            <div className="divide-y divide-[#EDE4D6]">
              {(order.order_items ?? []).map((it: any) => (
                <div key={it.id} className="flex items-center justify-between gap-3 py-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-stone-900">{it.product_name}</p>
                    <p className="text-stone-500">SKU {it.product_sku || '—'} · Qty {it.quantity} · GST {it.gst_percent ?? 12}%</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-bold text-[#681C2D]">{inr(it.total_price)}</p>
                    <p className="text-[10px] text-stone-400">{inr(it.unit_price)}/pc</p>
                  </div>
                </div>
              ))}
            </div>
            <dl className="space-y-1.5 border-t border-[#EDE4D6] pt-4 text-xs">
              <div className="flex justify-between"><dt className="text-stone-600">Subtotal</dt><dd className="font-semibold">{inr(order.subtotal)}</dd></div>
              {Number(order.discount) > 0 && <div className="flex justify-between"><dt className="text-stone-600">Discount {order.coupon_code ? `(${order.coupon_code})` : ''}</dt><dd className="font-semibold text-emerald-700">−{inr(order.discount)}</dd></div>}
              <div className="flex justify-between"><dt className="text-stone-600">GST</dt><dd className="font-semibold">{inr(order.gst_amount)}</dd></div>
              <div className="flex justify-between"><dt className="text-stone-600">Shipping</dt><dd className="font-semibold">{Number(order.shipping_charge) ? inr(order.shipping_charge) : 'Free'}</dd></div>
              <div className="flex justify-between border-t border-[#EDE4D6] pt-2 text-sm font-bold text-[#681C2D]"><dt>Grand total</dt><dd>{inr(order.grand_total)}</dd></div>
            </dl>
          </div>

          <div className="space-y-2 rounded-2xl border border-[#EDE4D6] bg-white p-5 text-xs shadow-sm">
            <h2 className="font-display text-lg font-bold text-[#24211F]">Customer</h2>
            <p><strong>Name:</strong> {cust.name || contact.name || addr.fullName || '—'}</p>
            <p><strong>Email:</strong> {cust.email || contact.email || '—'}</p>
            <p><strong>Phone:</strong> {cust.phone || contact.phone || addr.phone || '—'}</p>
            <div className="border-t border-[#EDE4D6] pt-3">
              <p className="mb-1 flex items-center gap-1 font-bold text-stone-800"><MapPin size={14} className="text-[#681C2D]" /> Shipping destination</p>
              <p>{addr.addressLine1 || addr.line1 || addr.address || ''}</p>
              {(addr.addressLine2 || addr.line2) && <p>{addr.addressLine2 || addr.line2}</p>}
              <p>{[addr.city, addr.state].filter(Boolean).join(', ')} {addr.pincode ? `– ${addr.pincode}` : ''}</p>
            </div>
            {order.customer_notes && <p className="border-t border-[#EDE4D6] pt-3"><strong>Customer note:</strong> {order.customer_notes}</p>}
          </div>
        </div>

        <div className="lg:col-span-5">
          <form onSubmit={save} className="space-y-4 rounded-2xl border border-[#EDE4D6] bg-white p-5 shadow-sm">
            <h2 className="font-display text-lg font-bold text-[#24211F]">Fulfilment</h2>
            <div>
              <label htmlFor="status" className="mb-1 block text-xs font-semibold text-stone-700">Status</label>
              <select id="status" value={newStatus} onChange={(e) => setNewStatus(e.target.value)} className="w-full rounded border border-[#EDE4D6] bg-white px-3 py-2 text-xs">
                {options.map((s) => <option key={s} value={s}>{ORDER_STATUS_LABELS[s] ?? s}</option>)}
              </select>
              <p className="mt-1 text-[10px] text-stone-400">Only valid next steps are listed. Use “Cancel Order” to cancel.</p>
            </div>

            <fieldset className={`space-y-3 rounded-xl border p-4 text-xs ${needsDispatch ? 'border-sky-200 bg-sky-50' : 'border-[#EDE4D6] bg-[#FAF7F0]'}`}>
              <legend className="flex items-center gap-1.5 px-1 font-bold text-sky-900"><Truck size={14} /> Dispatch details</legend>
              <div>
                <label htmlFor="courier" className="mb-1 block font-semibold text-stone-700">Courier / transporter {newStatus === 'shipped' && '*'}</label>
                <input id="courier" value={courier} onChange={(e) => setCourier(e.target.value)} placeholder="e.g. V-Trans, SafeExpress, BlueDart" className="w-full rounded border border-stone-300 bg-white px-3 py-1.5" />
              </div>
              <div>
                <label htmlFor="trk" className="mb-1 block font-semibold text-stone-700">Tracking / LR number {newStatus === 'shipped' && '*'}</label>
                <input id="trk" value={trackingNumber} onChange={(e) => setTrackingNumber(e.target.value)} placeholder="e.g. TRK-98765432" className="w-full rounded border border-stone-300 bg-white px-3 py-1.5 font-mono" />
              </div>
              <div>
                <label htmlFor="trkurl" className="mb-1 block font-semibold text-stone-700">Tracking link</label>
                <input id="trkurl" type="url" value={trackingUrl} onChange={(e) => setTrackingUrl(e.target.value)} placeholder="https://…" className="w-full rounded border border-stone-300 bg-white px-3 py-1.5" />
                {trackingUrl && <a href={trackingUrl} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 text-[10px] text-sky-700 hover:underline">Open <ExternalLink size={10} /></a>}
              </div>
            </fieldset>

            <div>
              <label htmlFor="notes" className="mb-1 block text-xs font-semibold text-stone-700">Internal notes</label>
              <textarea id="notes" rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Transport receipts, packing instructions… (not visible to the customer)" className="w-full rounded border border-[#EDE4D6] px-3 py-2 text-xs" />
            </div>

            <button type="submit" disabled={updating} className="w-full rounded bg-[#681C2D] py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#8B2B3F] disabled:opacity-50">
              {updating ? 'Saving…' : 'Save changes'}
            </button>
            {(order.shipped_at || order.delivered_at) && (
              <p className="text-[10.5px] text-stone-500">
                {order.shipped_at && <>Shipped {new Date(order.shipped_at).toLocaleString('en-IN')}. </>}
                {order.delivered_at && <>Delivered {new Date(order.delivered_at).toLocaleString('en-IN')}.</>}
              </p>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
