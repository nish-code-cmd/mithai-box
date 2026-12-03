/**
 * Sample catalogue shared by `pnpm seed` and the local-development preview fallback.
 * Original placeholder artwork lives in /public/sample. Every row is flagged is_sample by the seed script.
 */
export const SAMPLE_CATEGORIES = [
  { name: 'Mithai Boxes', slug: 'mithai-boxes', description: 'Traditional and contemporary rigid and folding sweet boxes', sort_order: 1 },
  { name: 'Dry Fruit Boxes', slug: 'dry-fruit-boxes', description: 'Multi-compartment luxury dry-fruit gift boxes and trays', sort_order: 2 },
  { name: 'Chocolate Boxes', slug: 'chocolate-boxes', description: 'Artisanal confectionery and praline packaging', sort_order: 3 },
  { name: 'Sweet Boxes', slug: 'sweet-boxes', description: 'Standard high-volume retail sweet packaging', sort_order: 4 },
  { name: 'Cake Boxes', slug: 'cake-boxes', description: 'Heavy-duty pastry and bakery packaging', sort_order: 5 },
  { name: 'Gift Hampers', slug: 'gift-hampers', description: 'Festive celebration hampers and gourmet baskets', sort_order: 6 },
  { name: 'Wedding Boxes', slug: 'wedding-boxes', description: 'Royal Indian wedding card and sweet presentation boxes', sort_order: 7 },
  { name: 'Folding Boxes', slug: 'folding-boxes', description: 'Compact flat-pack high-volume folding boxes', sort_order: 8 },
  { name: 'Corporate Gifting', slug: 'corporate-gifting', description: 'B2B executive gift boxes with logo branding', sort_order: 9 },
  { name: 'Customized Packaging', slug: 'customized-packaging', description: 'Tailor-made die-cut dimensions and hot-foil finishes', sort_order: 10 },
];

export type SampleSeed = {
  cat: string; name: string; slug: string; sku: string; description: string;
  price: number; mrp: number; moq: number; stock: number; hsn: string; weight: number;
  tiers: { minQty: number; maxQty?: number; pricePerUnit: number }[];
  dims: [number, number, number]; compartments: number; materials: string[]; colors: string[]; finishes: string[]; gsm: number;
  featured?: boolean; bestseller?: boolean; isNew?: boolean; tags: string[];
};

export const sampleTiers = (base: number) => [
  { minQty: 100, maxQty: 499, pricePerUnit: Math.round(base * 0.94) },
  { minQty: 500, maxQty: 999, pricePerUnit: Math.round(base * 0.88) },
  { minQty: 1000, pricePerUnit: Math.round(base * 0.82) },
];

export const SAMPLE_PRODUCTS: SampleSeed[] = [
  { cat: 'mithai-boxes', name: 'Royal Heritage 12-Cavity Gold Mithai Box', slug: 'royal-heritage-12-cavity-gold-mithai-box', sku: 'MB-MTH-001', description: 'Rigid kappa box with 12 gold-foiled cavities for premium Indian sweets. Food-safe grease-resistant liner included.', price: 85, mrp: 98, moq: 50, stock: 2400, hsn: '4819', weight: 320, tiers: sampleTiers(85), dims: [24, 18, 5], compartments: 12, materials: ['Kappa Board', 'Gold Foil', 'Food-grade liner'], colors: ['Deep Burgundy', 'Antique Gold'], finishes: ['Hot-foil stamping', 'Matte lamination'], gsm: 1200, featured: true, bestseller: true, tags: ['diwali', 'premium', 'rigid'] },
  { cat: 'mithai-boxes', name: 'Kaju Katli 1 Kg Window Mithai Box', slug: 'kaju-katli-1kg-window-mithai-box', sku: 'MB-MTH-002', description: 'Classic 1 kg sweet box with clear PET window and grease-proof tray. Ideal for kaju katli, barfi and pedha.', price: 32, mrp: 38, moq: 100, stock: 8000, hsn: '4819', weight: 140, tiers: sampleTiers(32), dims: [22, 16, 5], compartments: 1, materials: ['Duplex Board 350 GSM', 'PET window'], colors: ['Ivory', 'Maroon'], finishes: ['Gloss lamination'], gsm: 350, bestseller: true, tags: ['1kg', 'window', 'retail'] },
  { cat: 'mithai-boxes', name: 'Shagun 500 g Magnetic Mithai Box', slug: 'shagun-500g-magnetic-mithai-box', sku: 'MB-MTH-003', description: 'Magnetic-closure rigid box for 500 g assorted mithai with satin ribbon pull.', price: 64, mrp: 75, moq: 50, stock: 3200, hsn: '4819', weight: 260, tiers: sampleTiers(64), dims: [18, 14, 6], compartments: 1, materials: ['Rigid Board 1000 GSM', 'Satin ribbon'], colors: ['Royal Red', 'Emerald'], finishes: ['Soft-touch lamination', 'Spot UV'], gsm: 1000, isNew: true, tags: ['magnetic', 'gifting'] },
  { cat: 'dry-fruit-boxes', name: 'Diwali Shubh 4-Partition Dry Fruit Box', slug: 'diwali-shubh-4-partition-dry-fruit-box', sku: 'MB-DRY-001', description: 'Four removable compartments for almonds, cashews, raisins and pistachios, with golden tray inserts.', price: 120, mrp: 140, moq: 50, stock: 1800, hsn: '4819', weight: 450, tiers: sampleTiers(120), dims: [26, 26, 6], compartments: 4, materials: ['Rigid Board 1200 GSM', 'Gold PET trays'], colors: ['Burgundy', 'Gold'], finishes: ['Hot-foil stamping', 'Embossing'], gsm: 1200, featured: true, tags: ['diwali', 'dry-fruit', 'compartments'] },
  { cat: 'dry-fruit-boxes', name: 'Imperial 6-Cavity Dry Fruit Hamper Tray', slug: 'imperial-6-cavity-dry-fruit-hamper-tray', sku: 'MB-DRY-002', description: 'Six-cavity presentation tray with lid for festive dry-fruit hampers.', price: 145, mrp: 170, moq: 50, stock: 900, hsn: '4819', weight: 520, tiers: sampleTiers(145), dims: [30, 22, 6], compartments: 6, materials: ['Rigid Board', 'Velvet-finish insert'], colors: ['Midnight Blue', 'Gold'], finishes: ['Foil logo', 'Magnetic flap'], gsm: 1200, tags: ['hamper', 'luxury'] },
  { cat: 'chocolate-boxes', name: 'Elegance 16-Piece Praline & Chocolate Box', slug: 'elegance-16-piece-chocolate-box', sku: 'MB-CHO-001', description: 'Sixteen-cavity chocolate box with blister insert and ribbon closure.', price: 78, mrp: 92, moq: 100, stock: 4000, hsn: '4819', weight: 210, tiers: sampleTiers(78), dims: [20, 20, 4], compartments: 16, materials: ['Duplex Board', 'Blister insert'], colors: ['Chocolate Brown', 'Rose Gold'], finishes: ['Gloss lamination'], gsm: 400, tags: ['chocolate', 'valentine'] },
  { cat: 'cake-boxes', name: '1 Kg Cake Box with Window (Pack of 10)', slug: 'one-kg-cake-box-window', sku: 'MB-CAK-001', description: 'Corrugated-reinforced cake box with window, built to carry a 1 kg cake without bending.', price: 18, mrp: 22, moq: 200, stock: 12000, hsn: '4819', weight: 120, tiers: sampleTiers(18), dims: [26, 26, 12], compartments: 1, materials: ['Corrugated E-flute', 'PET window'], colors: ['White', 'Kraft'], finishes: ['Plain', 'Printed'], gsm: 300, tags: ['bakery', 'cake', 'window'] },
  { cat: 'wedding-boxes', name: 'Royal Wedding Celebration Hamper Box', slug: 'royal-wedding-celebration-hamper-box', sku: 'MB-WED-001', description: 'Grand wedding shagun box with dual-layer trays, brass-finish clasp and personalised nameplate.', price: 340, mrp: 390, moq: 25, stock: 600, hsn: '4819', weight: 900, tiers: sampleTiers(340), dims: [38, 28, 10], compartments: 8, materials: ['Rigid Board 1500 GSM', 'Brass-finish clasp', 'Velvet lining'], colors: ['Ivory & Gold', 'Maroon & Gold'], finishes: ['Hot-foil', 'Embossing', 'Custom nameplate'], gsm: 1500, featured: true, tags: ['wedding', 'shagun', 'custom'] },
  { cat: 'wedding-boxes', name: 'Shaadi Card & Mithai Combo Box', slug: 'shaadi-card-mithai-combo-box', sku: 'MB-WED-002', description: 'Combination box holding an invitation card and 250 g mithai with a printed sleeve.', price: 95, mrp: 110, moq: 100, stock: 2500, hsn: '4819', weight: 280, tiers: sampleTiers(95), dims: [24, 18, 5], compartments: 2, materials: ['Duplex Board', 'Printed sleeve'], colors: ['Custom'], finishes: ['Custom print', 'Gold foil'], gsm: 450, tags: ['wedding', 'invitation'] },
  { cat: 'folding-boxes', name: '250 g Folding Mithai Box (Pack of 100)', slug: 'folding-250g-mithai-box', sku: 'MB-FLD-001', description: 'Flat-pack folding box for 250 g sweets — lowest cost per piece for high-volume counters.', price: 9, mrp: 12, moq: 500, stock: 40000, hsn: '4819', weight: 40, tiers: sampleTiers(9), dims: [14, 11, 4], compartments: 1, materials: ['Duplex Board 300 GSM'], colors: ['White', 'Yellow', 'Red'], finishes: ['Plain', 'One-colour print'], gsm: 300, bestseller: true, tags: ['folding', 'bulk', 'budget'] },
  { cat: 'corporate-gifting', name: 'Executive Diwali Gift Box with Logo', slug: 'executive-diwali-gift-box-logo', sku: 'MB-COR-001', description: 'Corporate gifting box with laser-cut tray, brand-logo hot-foil on lid and optional dry-fruit insert.', price: 260, mrp: 300, moq: 50, stock: 1500, hsn: '4819', weight: 700, tiers: sampleTiers(260), dims: [32, 24, 9], compartments: 5, materials: ['Rigid Board', 'EVA insert'], colors: ['Charcoal', 'Burgundy', 'Navy'], finishes: ['Logo hot-foil', 'Soft-touch'], gsm: 1400, featured: true, tags: ['corporate', 'branding', 'diwali'] },
  { cat: 'customized-packaging', name: 'Custom Die-Cut Sweet Box (Your Size & Design)', slug: 'custom-die-cut-sweet-box', sku: 'MB-CUS-001', description: 'Made to your dimensions and artwork. Send your design via the custom packaging form for a quote.', price: 55, mrp: 65, moq: 500, stock: 5000, hsn: '4819', weight: 200, tiers: sampleTiers(55), dims: [20, 15, 5], compartments: 1, materials: ['Duplex / Rigid (your choice)'], colors: ['Custom'], finishes: ['Any'], gsm: 350, tags: ['custom', 'die-cut'] },
  { cat: 'gift-hampers', name: 'Festive Assorted Sweets Gift Box (Sold Out)', slug: 'festive-assorted-sweets-gift-box-sold-out', sku: 'MB-GFT-001', description: 'Eight-cavity festive hamper box. Currently sold out — demonstrates the out-of-stock state on the storefront.', price: 98, mrp: 115, moq: 50, stock: 0, hsn: '4819', weight: 380, tiers: sampleTiers(98), dims: [25, 20, 6], compartments: 8, materials: ['Rigid Board', 'Gold foil'], colors: ['Burgundy', 'Gold'], finishes: ['Hot-foil stamping'], gsm: 1200, tags: ['sample', 'sold-out'] },
];

/** Rows shaped exactly like public.products (minus category_id), used by the seed script. */
export function sampleProductRow(p: SampleSeed) {
  return {
    name: p.name, slug: p.slug, sku: p.sku, description: p.description,
    base_price: p.price, mrp: p.mrp, wholesale_price: Math.round(p.price * 0.82),
    min_order_qty: p.moq, unit: 'piece', stock: p.stock, low_stock_threshold: Math.max(15, Math.round(p.moq * 2)),
    gst_percent: 12, hsn_code: p.hsn, weight_grams: p.weight,
    images: [`/sample/${p.slug}.webp`, `/sample/${p.slug}-2.webp`, `/sample/${p.slug}-3.webp`], tags: p.tags,
    bulk_pricing_tiers: p.tiers,
    dimensions: { length: p.dims[0], width: p.dims[1], height: p.dims[2], unit: 'cm' },
    compartments: p.compartments, materials: p.materials, colors: p.colors, finishes: p.finishes, board_gsm: p.gsm,
    is_active: true, is_featured: !!p.featured, is_bestseller: !!p.bestseller, is_new_arrival: !!p.isNew,
    is_customizable: true, is_food_grade: true,
  };
}

/** Local-development preview only: product objects with a category, as the storefront components expect. */
export function samplePreviewProducts() {
  return SAMPLE_PRODUCTS.map((p, i) => {
    const cat = SAMPLE_CATEGORIES.find((c) => c.slug === p.cat)!;
    return { ...sampleProductRow(p), id: `preview-${p.slug}`, created_at: new Date(Date.UTC(2026, 11, 1) - i * 86400000).toISOString(), categories: { id: `preview-${cat.slug}`, name: cat.name, slug: cat.slug }, __preview: true };
  });
}

/** True only on a developer machine: the preview fallback must never serve real customers. */
export const PREVIEW_ENABLED = process.env.NODE_ENV !== 'production';

export function previewList(o: { category?: string; search?: string; sort?: string; offset: number; limit: number }) {
  let list = samplePreviewProducts();
  if (o.category) list = list.filter((p) => p.categories.slug === o.category);
  if (o.search) { const q = o.search.toLowerCase(); list = list.filter((p) => `${p.name} ${p.description} ${p.sku}`.toLowerCase().includes(q)); }
  if (o.sort === 'price_asc') list.sort((a, b) => a.base_price - b.base_price);
  else if (o.sort === 'price_desc') list.sort((a, b) => b.base_price - a.base_price);
  else if (o.sort === 'popular') list.sort((a, b) => Number(b.is_bestseller) - Number(a.is_bestseller) || Number(b.is_featured) - Number(a.is_featured));
  return { total: list.length, items: list.slice(o.offset, o.offset + o.limit) };
}
