'use client';

import React, { useState } from 'react';
import { calculateEffectivePrice, normalizeTiers, tierSavingsPercent } from '@/lib/pricing';
import { useRouter } from 'next/navigation';
import {
  ShoppingBag, Zap, Heart, Check, Share2, HelpCircle,
  ShieldCheck, AlertCircle, Sparkles, MessageCircle
} from 'lucide-react';
import { useCartStore } from '@/features/cart/store';
import Link from 'next/link';
import { ImageLightbox } from '@/components/product/ImageLightbox';

interface ProductDetailClientProps {
  product: any;
  inventory: any;
  variants?: { id: string; title: string; capacity: string | null; color: string | null; stock: number }[];
}

export function ProductDetailClient({ product, inventory, variants = [] }: ProductDetailClientProps) {
  const router = useRouter();
  const { addItem } = useCartStore();

  const productId = product.id || product._id;
  const basePrice = Number(product.basePrice ?? product.base_price ?? 0);
  // Same pricing rules as the server (base price + bulk slabs) so the price shown is the price charged.
  const tiers = normalizeTiers(product.bulk_pricing_tiers ?? product.bulkPricingTiers);
  const moq = Number(product.moq ?? product.min_order_qty ?? 1);
  const stock = product.stock ?? inventory?.quantity ?? 100;

  const rawImages = Array.isArray(product.images) && product.images.length > 0 ? product.images : [];
  const images = rawImages.length > 0
    ? rawImages.map((img: any) => typeof img === 'string' ? { url: img, altText: product.name } : img)
    : [{ url: '', altText: product.name }];

  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(moq);
  const [activeTab, setActiveTab] = useState<'specs' | 'pricing' | 'shipping'>('specs');
  const [copied, setCopied] = useState(false);
  const [lightbox, setLightbox] = useState(false);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const [wishlisted, setWishlisted] = useState(false);

  const toggleWishlist = async () => {
    const next = !wishlisted;
    setWishlisted(next);
    try {
      const res = await fetch(next ? '/api/wishlist' : `/api/wishlist?productId=${encodeURIComponent(productId)}`, {
        method: next ? 'POST' : 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: next ? JSON.stringify({ productId }) : undefined,
      });
      if (res.status === 401) { setWishlisted(false); router.push(`/auth/login?returnUrl=${encodeURIComponent(`/products/${product.slug}`)}`); return; }
      if (!res.ok) throw new Error();
      (window as any).__showToast?.(next ? 'Saved to your wishlist' : 'Removed from wishlist', 'success');
    } catch { setWishlisted(!next); (window as any).__showToast?.('Could not update wishlist', 'error'); }
  };

  // Calculate tier price if applicable
  const getUnitPrice = (qty: number) => calculateEffectivePrice(basePrice, qty, tiers);

  const currentUnitPrice = getUnitPrice(quantity);
  const currentTotal = currentUnitPrice * quantity;

  const handleAddToCart = () => {
    addItem({
      productId,
      name: product.name,
      sku: product.sku || '',
      slug: product.slug,
      imageUrl: images[selectedImage]?.url || images[0]?.url,
      quantity,
      unitPrice: currentUnitPrice,
      totalPrice: currentTotal,
      moq,
    });
    if ((window as any).__showToast) {
      (window as any).__showToast(`Added ${quantity} units to your cart`, 'success');
    }
  };

  const handleBuyNow = () => {
    handleAddToCart();
    router.push('/checkout');
  };

  const handleShare = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="bg-white border border-[#EDE4D6] rounded-2xl shadow-sm overflow-hidden p-6 lg:p-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Gallery */}
        <div className="lg:col-span-6 space-y-4">
          <div
            className="relative aspect-square bg-[#FAF7F0] border border-[#EDE4D6] rounded-xl overflow-hidden flex items-center justify-center"
            onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 }); }}
            onMouseLeave={() => setZoom(null)}
          >
            {images[selectedImage]?.url ? (
              <button type="button" onClick={() => setLightbox(true)} aria-label="Open image full screen" className="block h-full w-full cursor-zoom-in">
                <img
                  src={images[selectedImage].url}
                  alt={images[selectedImage].altText || `${product.name} — image ${selectedImage + 1}`}
                  width={1200}
                  height={1200}
                  fetchPriority="high"
                  className="h-full w-full object-cover object-center transition-transform duration-200 ease-out will-change-transform motion-reduce:transition-none"
                  style={zoom ? { transform: 'scale(1.6)', transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
                />
              </button>
            ) : (
              <div className="text-center p-8 text-stone-400">
                <span className="font-display text-2xl text-stone-300 block mb-1">Mithai Box Wala</span>
                <span className="text-sm">Manufactured by Ajay Packers</span>
              </div>
            )}

            {(product.is_customizable ?? product.isCustomizable) && (
              <div className="absolute top-4 left-4 bg-[#B8955A] text-white text-xs font-semibold px-2.5 py-1 rounded shadow-sm">
                Custom Logo Printing Available
              </div>
            )}
          </div>

          {/* Thumbnails */}
          {images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-2">
              {images.map((img: any, idx: number) => (
                <button
                  key={idx}
                  onClick={() => setSelectedImage(idx)}
                  aria-label={`Show image ${idx + 1}`}
                  aria-pressed={selectedImage === idx}
                  className={`w-20 h-20 rounded-lg overflow-hidden border-2 flex-shrink-0 transition-all ${
                    selectedImage === idx ? 'border-[#681C2D] shadow-md' : 'border-[#EDE4D6] opacity-75 hover:opacity-100'
                  }`}
                >
                  <img src={img.url} alt={`${product.name} thumbnail ${idx + 1}`} loading="lazy" width={80} height={80} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Information */}
        <div className="lg:col-span-6 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#B8955A] uppercase tracking-wider">
                {(product.categories?.name ?? product.category?.name) || 'Sweet Packaging'}
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleShare}
                  className="flex min-h-11 items-center gap-1.5 rounded-full px-3 text-xs text-stone-500 transition-colors hover:text-[#681C2D]"
                >
                  <Share2 size={15} />
                  <span>{copied ? 'Copied!' : 'Share'}</span>
                </button>
              </div>
            </div>

            <h1 className="font-display text-3xl font-bold text-[#24211F] leading-tight">
              {product.name}
            </h1>

            <div className="flex items-center gap-4 text-xs text-stone-500">
              <span>SKU: <strong className="text-stone-700">{product.sku}</strong></span>
              <span>•</span>
              <span>MOQ: <strong className="text-stone-700">{moq} {product.unit || 'pcs'}</strong></span>
              <span>•</span>
              <span className="text-emerald-700 font-semibold flex items-center gap-1">
                <Check size={14} /> Ready for Dispatch
              </span>
            </div>

            {/* Pricing Box */}
            <div className="p-4 bg-[#FAF7F0] border border-[#EDE4D6] rounded-xl flex items-baseline justify-between">
              <div>
                <div className="flex items-baseline gap-2">
                  <span className="font-display text-3xl font-bold text-[#681C2D]">
                    ₹{currentUnitPrice.toLocaleString('en-IN')}
                  </span>
                  {Number(product.mrp) > basePrice && (
                    <span className="text-sm text-stone-400 line-through">
                      ₹{Number(product.mrp).toLocaleString('en-IN')}
                    </span>
                  )}
                  <span className="text-xs text-stone-500">/ {product.unit || 'piece'}</span>
                </div>
                <p className="text-[11px] text-stone-500 mt-1">
                  100% advance payment required before dispatch.
                </p>
              </div>

              <div className="text-right">
                <span className="text-xs text-stone-500 block">Total for {quantity} pcs</span>
                <span className="text-lg font-bold text-[#24211F]">
                  ₹{currentTotal.toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            {/* Quantity Selector */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-[#24211F] block">
                Quantity (Minimum Order: {moq})
              </label>
              <div className="flex items-center gap-4">
                <div className="flex items-center border border-[#EDE4D6] rounded-lg bg-white overflow-hidden">
                  <button
                    onClick={() => setQuantity((q) => Math.max(moq, q - 10))}
                    aria-label="Decrease quantity" className="h-11 w-11 text-lg text-stone-600 hover:bg-[#FAF7F0] font-bold transition-colors"
                  >
                    −
                  </button>
                  <input
                    type="number"
                    min={moq}
                    value={quantity}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      setQuantity(isNaN(val) ? moq : Math.max(moq, val));
                    }}
                    aria-label="Quantity" inputMode="numeric" className="h-11 w-20 text-center text-base font-bold border-x border-[#EDE4D6] focus:outline-none"
                  />
                  <button
                    onClick={() => setQuantity((q) => q + 10)}
                    aria-label="Increase quantity" className="h-11 w-11 text-lg text-stone-600 hover:bg-[#FAF7F0] font-bold transition-colors"
                  >
                    +
                  </button>
                </div>

                {tiers.length > 0 && (
                  <span className="text-xs text-[#B8955A] font-medium flex items-center gap-1">
                    <Sparkles size={14} /> Volume pricing applied
                  </span>
                )}
              </div>
            </div>

            {variants.length > 0 && (
              <div className="rounded-lg border border-[#EDE4D6] bg-[#FAF7F0] p-3 text-xs">
                <p className="mb-1.5 font-semibold text-[#24211F]">Also available in</p>
                <ul className="flex flex-wrap gap-1.5">
                  {variants.map((v) => (
                    <li key={v.id} className={`rounded-full border px-2.5 py-1 ${v.stock > 0 ? 'border-[#EDE4D6] bg-white text-stone-700' : 'border-stone-200 bg-stone-100 text-stone-400 line-through'}`}>{v.title}{v.capacity && v.capacity !== v.title ? ` · ${v.capacity}` : ''}</li>
                  ))}
                </ul>
                <p className="mt-2 text-stone-500">To order a specific option, add a note in <Link href={`/wholesale`} className="font-semibold text-[#681C2D] underline">a quote request</Link>.</p>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className={`font-semibold ${Number(stock) === 0 ? 'text-rose-600' : Number(stock) <= Number(product.low_stock_threshold ?? 15) ? 'text-amber-600' : 'text-emerald-700'}`}>
                {Number(stock) === 0 ? 'Out of stock' : Number(stock) <= Number(product.low_stock_threshold ?? 15) ? `Only ${stock} left — order soon` : 'In stock · ready to dispatch'}
              </span>
              {(product.is_customizable ?? product.isCustomizable) && (
                <a href={`/custom-packaging?product=${encodeURIComponent(product.slug)}`} className="font-semibold text-[#681C2D] underline-offset-2 hover:underline">
                  Request Custom Branding →
                </a>
              )}
            </div>

            <button type="button" onClick={toggleWishlist} aria-pressed={wishlisted} className="inline-flex min-h-11 items-center gap-2 text-xs font-semibold text-[#681C2D] transition hover:text-[#4A1420]">
              <Heart size={16} fill={wishlisted ? 'currentColor' : 'none'} aria-hidden /> {wishlisted ? 'Saved to wishlist' : 'Add to wishlist'}
            </button>

            {/* CTAs */}
            <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                onClick={handleAddToCart} disabled={Number(stock) === 0}
                className="w-full py-3.5 px-6 border-2 border-[#681C2D] text-[#681C2D] hover:bg-[#681C2D] hover:text-white rounded-lg font-semibold text-sm flex items-center justify-center gap-2 transition-all duration-200"
              >
                <ShoppingBag size={18} />
                <span>Add to Cart</span>
              </button>

              <button
                onClick={handleBuyNow} disabled={Number(stock) === 0}
                className="w-full py-3.5 px-6 bg-[#681C2D] hover:bg-[#8B2B3F] text-white rounded-lg font-semibold text-sm flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all duration-200"
              >
                <Zap size={18} />
                <span>Buy Now</span>
              </button>
            </div>

            <div className="pt-2">
              <Link
                href="/wholesale"
                className="w-full py-2.5 px-4 bg-[#FAF7F0] hover:bg-[#EDE4D6] border border-[#B8955A]/40 rounded-lg text-xs font-semibold text-[#681C2D] flex items-center justify-center gap-2 transition-colors"
              >
                <MessageCircle size={15} />
                <span>Request Custom Bulk Quotation (500+ Units)</span>
              </Link>
            </div>
          </div>

          {/* Specifications and Tabs */}
          <div className="mt-8 pt-6 border-t border-[#EDE4D6]">
            <div className="flex border-b border-[#EDE4D6] mb-4 gap-6 text-xs font-semibold">
              <button
                onClick={() => setActiveTab('specs')}
                className={`pb-2 transition-colors border-b-2 ${
                  activeTab === 'specs' ? 'border-[#681C2D] text-[#681C2D]' : 'border-transparent text-stone-500 hover:text-stone-800'
                }`}
              >
                Box Specifications
              </button>
              {tiers.length > 0 && (
                <button
                  onClick={() => setActiveTab('pricing')}
                  className={`pb-2 transition-colors border-b-2 ${
                    activeTab === 'pricing' ? 'border-[#681C2D] text-[#681C2D]' : 'border-transparent text-stone-500 hover:text-stone-800'
                  }`}
                >
                  Wholesale Tiers
                </button>
              )}
              <button
                onClick={() => setActiveTab('shipping')}
                className={`pb-2 transition-colors border-b-2 ${
                  activeTab === 'shipping' ? 'border-[#681C2D] text-[#681C2D]' : 'border-transparent text-stone-500 hover:text-stone-800'
                }`}
              >
                Dispatch & Transport
              </button>
            </div>

            {activeTab === 'specs' && (
              <div className="text-xs space-y-2 text-stone-700">
                {product.dimensions && (
                  <div className="flex justify-between py-1 border-b border-stone-100">
                    <span className="text-stone-500">Dimensions:</span>
                    <span className="font-semibold">
                      {product.dimensions.length} × {product.dimensions.width} × {product.dimensions.height} {product.dimensions.unit || 'cm'}
                    </span>
                  </div>
                )}
                {product.compartments && (
                  <div className="flex justify-between py-1 border-b border-stone-100">
                    <span className="text-stone-500">Cavities / Compartments:</span>
                    <span className="font-semibold">{product.compartments} Compartments</span>
                  </div>
                )}
                {product.finishes?.length > 0 && (
                  <div className="flex justify-between py-1 border-b border-stone-100">
                    <span className="text-stone-500">Finish:</span>
                    <span className="font-semibold">{product.finishes.join(', ')}</span>
                  </div>
                )}
                {product.board_gsm && (
                  <div className="flex justify-between py-1 border-b border-stone-100">
                    <span className="text-stone-500">Board thickness:</span>
                    <span className="font-semibold">{product.board_gsm} GSM</span>
                  </div>
                )}
                {product.is_food_grade && (
                  <div className="flex justify-between py-1 border-b border-stone-100">
                    <span className="text-stone-500">Food safety:</span>
                    <span className="font-semibold">Food-grade</span>
                  </div>
                )}
                {product.materials?.length > 0 && (
                  <div className="flex justify-between py-1 border-b border-stone-100">
                    <span className="text-stone-500">Material:</span>
                    <span className="font-semibold">{product.materials.join(', ')}</span>
                  </div>
                )}
                {product.colors?.length > 0 && (
                  <div className="flex justify-between py-1 border-b border-stone-100">
                    <span className="text-stone-500">Available Colors:</span>
                    <span className="font-semibold">{product.colors.join(', ')}</span>
                  </div>
                )}
                <div className="flex justify-between py-1">
                  <span className="text-stone-500">Manufacturer:</span>
                  <span className="font-semibold">Ajay Packers, Mirzapur UP</span>
                </div>
              </div>
            )}

            {activeTab === 'pricing' && tiers.length > 0 && (
              <div className="overflow-x-auto text-xs">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#FAF7F0] text-stone-600">
                      <th className="p-2 border border-[#EDE4D6]">Quantity Range</th>
                      <th className="p-2 border border-[#EDE4D6]">Price per Unit</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tiers.map((tier: any, i: number) => (
                      <tr
                        key={i}
                        onClick={() => setQuantity(Math.max(tier.minQty, moq))}
                        title="Click to set this quantity"
                        className={`cursor-pointer border-b border-[#EDE4D6] transition-colors hover:bg-[#FAF7F0] ${currentUnitPrice === tier.pricePerUnit ? 'bg-[#B8955A]/10' : ''}`}
                      >
                        <td className="p-2">
                          {tier.minQty} {tier.maxQty ? `– ${tier.maxQty}` : '+'} units
                        </td>
                        <td className="p-2 font-bold text-[#681C2D]">
                          ₹{tier.pricePerUnit.toLocaleString('en-IN')}
                          {tierSavingsPercent(basePrice, tier.pricePerUnit) > 0 && (
                            <span className="ml-2 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                              Save {tierSavingsPercent(basePrice, tier.pricePerUnit)}%
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === 'shipping' && (
              <div className="text-xs text-stone-600 space-y-2">
                <p><strong>Standard Dispatch:</strong> 2 business days from order confirmation.</p>
                <p><strong>Weekend Policy:</strong> Orders received on Friday dispatch the following Monday.</p>
                <p><strong>Shipping Charges:</strong> Calculated and applicable extra based on carton volume and destination.</p>
                <p><strong>Return Policy:</strong> Strict no-return policy once dispatched from factory.</p>
              </div>
            )}
          </div>
        </div>
      </div>
      {lightbox && images[selectedImage]?.url && <ImageLightbox images={images} index={selectedImage} onIndex={setSelectedImage} onClose={() => setLightbox(false)} />}
    </div>
  );
}
