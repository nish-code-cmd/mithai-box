-- Security hardening. Safe to run more than once; every step is guarded so a missing table never aborts it.

-- 1) Admin session control: "sign out everywhere" and password changes revoke every older admin session.
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS sessions_valid_after TIMESTAMPTZ;

-- 2) Activity log (sign-ins, failed attempts, password changes, settings edits). Written only by the server.
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity TEXT NOT NULL,
  entity_id TEXT,
  ip_address TEXT,
  changes JSONB,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON public.audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON public.audit_logs(action, created_at DESC);
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins read audit logs" ON public.audit_logs;
CREATE POLICY "Admins read audit logs" ON public.audit_logs FOR SELECT TO authenticated USING (public.is_admin());
-- No INSERT/UPDATE/DELETE policy on purpose: only the server (service role) can write, and nobody can edit history.

-- 3) Anonymous visitors must never touch private data, even if a policy is added by mistake later.
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'profiles','orders','order_items','addresses','cart_items','wishlists','coupons','wholesale_enquiries',
    'inventory_logs','audit_logs','webhook_events','newsletter_subscribers','rate_limit_buckets'
  ] LOOP
    IF to_regclass('public.' || t) IS NOT NULL THEN
      EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
      EXECUTE format('REVOKE ALL ON public.%I FROM anon', t);
    END IF;
  END LOOP;
END $$;

-- 4) Customers can edit only their own descriptive fields. role / is_active / email / sessions_valid_after are
--    changeable by the server (service role) only, on top of the existing protect_profile_role trigger.
REVOKE UPDATE ON public.profiles FROM authenticated;
GRANT UPDATE (name, phone, company, gstin, updated_at) ON public.profiles TO authenticated;
REVOKE INSERT, DELETE ON public.profiles FROM authenticated;

-- 5) Server-only helper functions cannot be called with a browser key.
DO $$
BEGIN
  IF to_regprocedure('public.consume_rate_limit(text,timestamptz)') IS NOT NULL THEN
    EXECUTE 'REVOKE ALL ON FUNCTION public.consume_rate_limit(text,timestamptz) FROM PUBLIC, anon, authenticated';
  END IF;
  IF to_regprocedure('public.low_stock_products()') IS NOT NULL THEN
    EXECUTE 'REVOKE ALL ON FUNCTION public.low_stock_products() FROM PUBLIC, anon, authenticated';
  END IF;
END $$;
