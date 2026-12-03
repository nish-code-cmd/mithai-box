-- ============================================================
-- MITHAI BOX WALA — ADDITIVE UPGRADE MIGRATION (idempotent)
-- Safe to run on top of 20261114_production_master.sql.
-- Adds: rich packaging metadata, fulfilment tracking, wishlists,
-- newsletter, enquiry artwork, atomic stock functions, storage buckets.
-- ============================================================

-- ---------- PRODUCTS: packaging metadata ----------
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS bulk_pricing_tiers JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS dimensions JSONB;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS compartments INTEGER;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS materials TEXT[] NOT NULL DEFAULT '{}';
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS colors TEXT[] NOT NULL DEFAULT '{}';
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS finishes TEXT[] NOT NULL DEFAULT '{}';
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS board_gsm INTEGER;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS is_food_grade BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS is_customizable BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS is_bestseller BOOLEAN NOT NULL DEFAULT FALSE;

-- ---------- ORDERS: fulfilment ----------
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS courier_name TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS tracking_number TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS tracking_url TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS admin_notes TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS shipped_at TIMESTAMPTZ;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS delivered_at TIMESTAMPTZ;

ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS product_sku TEXT;
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS gst_percent NUMERIC(5,2);

-- ---------- CART ----------
ALTER TABLE public.cart_items ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

-- ---------- COUPONS ----------
ALTER TABLE public.coupons ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE public.coupons ADD COLUMN IF NOT EXISTS valid_from TIMESTAMPTZ;
ALTER TABLE public.coupons ADD COLUMN IF NOT EXISTS usage_limit INTEGER;

-- ---------- WHOLESALE ENQUIRIES (CRM) ----------
ALTER TABLE public.wholesale_enquiries ADD COLUMN IF NOT EXISTS box_type TEXT;
ALTER TABLE public.wholesale_enquiries ADD COLUMN IF NOT EXISTS quantity INTEGER;
ALTER TABLE public.wholesale_enquiries ADD COLUMN IF NOT EXISTS artwork_url TEXT;
ALTER TABLE public.wholesale_enquiries ADD COLUMN IF NOT EXISTS admin_notes TEXT;
ALTER TABLE public.wholesale_enquiries ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
ALTER TABLE public.wholesale_enquiries ALTER COLUMN phone DROP NOT NULL;

-- ---------- WISHLISTS ----------
CREATE TABLE IF NOT EXISTS public.wishlists (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, product_id)
);
ALTER TABLE public.wishlists ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Customers manage own wishlist" ON public.wishlists;
CREATE POLICY "Customers manage own wishlist"
ON public.wishlists FOR ALL TO authenticated
USING (user_id = (SELECT auth.uid()) OR public.is_admin())
WITH CHECK (user_id = (SELECT auth.uid()) OR public.is_admin());
CREATE INDEX IF NOT EXISTS idx_wishlists_user ON public.wishlists(user_id);

-- ---------- NEWSLETTER ----------
CREATE TABLE IF NOT EXISTS public.newsletter_subscribers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.newsletter_subscribers ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admin view newsletter" ON public.newsletter_subscribers;
CREATE POLICY "Admin view newsletter"
ON public.newsletter_subscribers FOR SELECT TO authenticated
USING (public.is_admin());

-- ---------- RATE LIMITING (persistent, service-role only) ----------
CREATE TABLE IF NOT EXISTS public.rate_limit_buckets (
    fingerprint TEXT PRIMARY KEY,
    count INTEGER NOT NULL DEFAULT 0,
    expires_at TIMESTAMPTZ NOT NULL
);
ALTER TABLE public.rate_limit_buckets ENABLE ROW LEVEL SECURITY; -- no policies: service role only
CREATE INDEX IF NOT EXISTS idx_rate_limit_expires ON public.rate_limit_buckets(expires_at);

CREATE OR REPLACE FUNCTION public.consume_rate_limit(p_fingerprint TEXT, p_expires_at TIMESTAMPTZ)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE v_count INTEGER;
BEGIN
    DELETE FROM public.rate_limit_buckets WHERE expires_at < NOW();
    INSERT INTO public.rate_limit_buckets (fingerprint, count, expires_at)
    VALUES (p_fingerprint, 1, p_expires_at)
    ON CONFLICT (fingerprint) DO UPDATE SET count = public.rate_limit_buckets.count + 1
    RETURNING count INTO v_count;
    RETURN v_count;
END;
$$;
REVOKE ALL ON FUNCTION public.consume_rate_limit(TEXT, TIMESTAMPTZ) FROM PUBLIC, anon, authenticated;

-- ---------- ATOMIC STOCK FUNCTIONS (service role only) ----------
-- Deduct stock only if enough exists. Returns TRUE on success.
CREATE OR REPLACE FUNCTION public.decrement_stock(p_product_id UUID, p_qty INTEGER, p_reason TEXT, p_actor TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE v_prev INTEGER; v_new INTEGER;
BEGIN
    SELECT stock INTO v_prev FROM public.products WHERE id = p_product_id FOR UPDATE;
    IF NOT FOUND OR v_prev < p_qty THEN
        RETURN FALSE;
    END IF;
    v_new := v_prev - p_qty;
    UPDATE public.products SET stock = v_new WHERE id = p_product_id;
    INSERT INTO public.inventory_logs (product_id, previous_stock, new_stock, change_qty, reason, created_by)
    VALUES (p_product_id, v_prev, v_new, -p_qty, p_reason, p_actor);
    RETURN TRUE;
END;
$$;

-- Apply a signed stock adjustment (never below 0) and write the audit log. Returns the new stock.
CREATE OR REPLACE FUNCTION public.adjust_stock(p_product_id UUID, p_delta INTEGER, p_reason TEXT, p_actor TEXT)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE v_prev INTEGER; v_new INTEGER;
BEGIN
    SELECT stock INTO v_prev FROM public.products WHERE id = p_product_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'PRODUCT_NOT_FOUND';
    END IF;
    v_new := GREATEST(0, v_prev + p_delta);
    UPDATE public.products SET stock = v_new WHERE id = p_product_id;
    IF v_new <> v_prev THEN
        INSERT INTO public.inventory_logs (product_id, previous_stock, new_stock, change_qty, reason, created_by)
        VALUES (p_product_id, v_prev, v_new, v_new - v_prev, p_reason, p_actor);
    END IF;
    RETURN v_new;
END;
$$;

REVOKE ALL ON FUNCTION public.decrement_stock(UUID, INTEGER, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.adjust_stock(UUID, INTEGER, TEXT, TEXT) FROM PUBLIC, anon, authenticated;

-- Low-stock products evaluated against the numeric column (not a string literal).
CREATE OR REPLACE FUNCTION public.low_stock_products()
RETURNS SETOF public.products
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT * FROM public.products WHERE is_active = TRUE AND stock <= low_stock_threshold ORDER BY stock ASC;
$$;
REVOKE ALL ON FUNCTION public.low_stock_products() FROM PUBLIC, anon, authenticated;

-- ---------- STORAGE BUCKETS ----------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types) VALUES
  ('product-images',  'product-images',  TRUE,  10485760, ARRAY['image/jpeg','image/png','image/webp','image/avif']),
  ('category-images', 'category-images', TRUE,  10485760, ARRAY['image/jpeg','image/png','image/webp','image/avif']),
  ('custom-designs',  'custom-designs',  FALSE, 10485760, ARRAY['image/jpeg','image/png','image/webp','image/svg+xml','application/pdf'])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Public read for the two public image buckets; writes happen through the service role only.
DROP POLICY IF EXISTS "Public read product and category images" ON storage.objects;
CREATE POLICY "Public read product and category images"
ON storage.objects FOR SELECT TO anon, authenticated
USING (bucket_id IN ('product-images', 'category-images'));

-- ---------- SEED: bulk tiers for the three launch products ----------
UPDATE public.products SET
  bulk_pricing_tiers = '[{"minQty":100,"maxQty":499,"pricePerUnit":112},{"minQty":500,"maxQty":999,"pricePerUnit":104},{"minQty":1000,"pricePerUnit":95}]'::jsonb,
  dimensions = '{"length":22,"width":16,"height":5,"unit":"cm"}'::jsonb,
  compartments = 1, materials = ARRAY['Rigid board','Food-grade grease-proof lining'],
  colors = ARRAY['Burgundy','Gold'], finishes = ARRAY['Gold foil','Matte lamination'],
  board_gsm = 1200, hsn_code = COALESCE(hsn_code, '48191010'), is_bestseller = TRUE
WHERE slug = 'royal-burgundy-gold-foil-mithai-box-500g' AND bulk_pricing_tiers = '[]'::jsonb;

UPDATE public.products SET
  bulk_pricing_tiers = '[{"minQty":100,"maxQty":499,"pricePerUnit":252},{"minQty":500,"pricePerUnit":235}]'::jsonb,
  dimensions = '{"length":28,"width":28,"height":7,"unit":"cm"}'::jsonb,
  compartments = 4, materials = ARRAY['Rigid board','Velvet-touch wrap'],
  colors = ARRAY['Midnight Blue','Gold'], finishes = ARRAY['Velvet lamination','Magnetic closure'],
  board_gsm = 1400, hsn_code = COALESCE(hsn_code, '48191010')
WHERE slug = 'imperial-4-partition-dry-fruit-sweet-hamper-box' AND bulk_pricing_tiers = '[]'::jsonb;

UPDATE public.products SET
  bulk_pricing_tiers = '[{"minQty":250,"maxQty":999,"pricePerUnit":190},{"minQty":1000,"pricePerUnit":172}]'::jsonb,
  dimensions = '{"length":30,"width":24,"height":8,"unit":"cm"}'::jsonb,
  compartments = 2, materials = ARRAY['Rigid board','Satin ribbon'],
  colors = ARRAY['Ivory','Gold'], finishes = ARRAY['Gold foil monogram','Spot UV'],
  board_gsm = 1400, hsn_code = COALESCE(hsn_code, '48191010'), is_bestseller = TRUE
WHERE slug = 'royal-shagun-wedding-sweet-box-1kg' AND bulk_pricing_tiers = '[]'::jsonb;
