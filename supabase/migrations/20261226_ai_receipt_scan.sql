-- AI Receipt Scan: Subscription Plan & Monthly Usage Quota
-- Jalankan di Supabase Dashboard -> SQL Editor

-- 1. Tabel langganan / tier user
CREATE TABLE IF NOT EXISTS public.user_subscriptions (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  plan TEXT NOT NULL DEFAULT 'free' CHECK (plan IN ('free', 'pro')),
  expires_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.user_subscriptions ENABLE ROW LEVEL SECURITY;

-- User hanya boleh membaca plan miliknya sendiri (tidak bisa ubah sendiri ke pro!)
DROP POLICY IF EXISTS "Users can view own subscription" ON public.user_subscriptions;
CREATE POLICY "Users can view own subscription"
  ON public.user_subscriptions
  FOR SELECT
  USING (auth.uid() = user_id);

-- 2. Tabel pemakaian scan AI per bulan
CREATE TABLE IF NOT EXISTS public.ai_scan_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  month TEXT NOT NULL, -- format: 'YYYY-MM', contoh '2026-12'
  scan_count INTEGER NOT NULL DEFAULT 0 CHECK (scan_count >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, month)
);

CREATE INDEX IF NOT EXISTS idx_ai_scan_usage_user_month
  ON public.ai_scan_usage (user_id, month);

ALTER TABLE public.ai_scan_usage ENABLE ROW LEVEL SECURITY;

-- User hanya boleh melihat jumlah pemakaiannya sendiri (update hanya lewat Edge Function service_role)
DROP POLICY IF EXISTS "Users can view own ai scan usage" ON public.ai_scan_usage;
CREATE POLICY "Users can view own ai scan usage"
  ON public.ai_scan_usage
  FOR SELECT
  USING (auth.uid() = user_id);

-- 3. Helper RPC untuk increment atomik (hanya dipanggil service_role dari Edge Function)
CREATE OR REPLACE FUNCTION public.increment_ai_scan_usage(
  p_user_id UUID,
  p_month TEXT
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_new_count INTEGER;
BEGIN
  INSERT INTO public.ai_scan_usage (user_id, month, scan_count, updated_at)
  VALUES (p_user_id, p_month, 1, NOW())
  ON CONFLICT (user_id, month)
  DO UPDATE SET
    scan_count = public.ai_scan_usage.scan_count + 1,
    updated_at = NOW()
  RETURNING scan_count INTO v_new_count;

  RETURN v_new_count;
END;
$$;

REVOKE ALL ON FUNCTION public.increment_ai_scan_usage(UUID, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.increment_ai_scan_usage(UUID, TEXT) TO service_role;
