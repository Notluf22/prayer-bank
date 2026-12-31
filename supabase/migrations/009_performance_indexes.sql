-- ============================================================
-- 009: Performance Optimization — Composite/Partial Indexes & RLS
-- Run in Supabase SQL Editor to speed up queries and RLS checks
-- ============================================================

-- 1. Partial & composite indexes matching actual query patterns

-- Fast random prayer draw & single-hop prayer gifting (WHERE status = 'available' AND type = $1)
CREATE INDEX IF NOT EXISTS prayers_available_type_idx
  ON public.prayers (type)
  WHERE status = 'available';

-- Fast Vault "Shared" tab (WHERE depositor_id = $1 ORDER BY created_at DESC)
CREATE INDEX IF NOT EXISTS prayers_depositor_created_idx
  ON public.prayers (depositor_id, created_at DESC);

-- Fast Vault "Received" tab (WHERE withdrawn_by = $1 ORDER BY created_at DESC)
CREATE INDEX IF NOT EXISTS prayers_withdrawn_created_idx
  ON public.prayers (withdrawn_by, created_at DESC)
  WHERE withdrawn_by IS NOT NULL;

-- Fast Constellation sparks lookup (WHERE depositor_id = $1 AND withdrawn_by IS NOT NULL)
CREATE INDEX IF NOT EXISTS prayers_depositor_sparks_idx
  ON public.prayers (depositor_id)
  WHERE withdrawn_by IS NOT NULL;

-- Fast Needs Wall feed (WHERE status = 'pending' ORDER BY created_at DESC)
CREATE INDEX IF NOT EXISTS needs_pending_created_idx
  ON public.needs (created_at DESC)
  WHERE status = 'pending';

-- Foreign key lookup indexes for gift_cards
CREATE INDEX IF NOT EXISTS gift_cards_from_user_idx
  ON public.gift_cards (from_user_id);

CREATE INDEX IF NOT EXISTS gift_cards_prayer_id_idx
  ON public.gift_cards (prayer_id)
  WHERE prayer_id IS NOT NULL;

-- 2. Optimize RLS policies: wrap auth.uid() in (select auth.uid())
--    so Postgres evaluates it once per statement instead of once per row.

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE USING ((SELECT auth.uid()) = id);

DROP POLICY IF EXISTS "prayers_select_available" ON public.prayers;
CREATE POLICY "prayers_select_available" ON public.prayers
  FOR SELECT USING (
    status = 'available'
    OR depositor_id = (SELECT auth.uid())
    OR withdrawn_by = (SELECT auth.uid())
  );

DROP POLICY IF EXISTS "prayers_insert_own" ON public.prayers;
CREATE POLICY "prayers_insert_own" ON public.prayers
  FOR INSERT WITH CHECK (depositor_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "prayers_update" ON public.prayers;
CREATE POLICY "prayers_update" ON public.prayers
  FOR UPDATE USING (
    depositor_id = (SELECT auth.uid())
    OR withdrawn_by = (SELECT auth.uid())
    OR status = 'available'
  );

DROP POLICY IF EXISTS "gift_cards_select" ON public.gift_cards;
CREATE POLICY "gift_cards_select" ON public.gift_cards
  FOR SELECT USING (
    from_user_id = (SELECT auth.uid())
    OR redeemed_by = (SELECT auth.uid())
    OR redeemed_by IS NULL
  );

DROP POLICY IF EXISTS "gift_cards_insert_own" ON public.gift_cards;
CREATE POLICY "gift_cards_insert_own" ON public.gift_cards
  FOR INSERT WITH CHECK (from_user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "transactions_select_own" ON public.transactions;
CREATE POLICY "transactions_select_own" ON public.transactions
  FOR SELECT USING (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "needs_insert_own" ON public.needs;
CREATE POLICY "needs_insert_own" ON public.needs
  FOR INSERT WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "adoration_sessions_select" ON public.adoration_sessions;
CREATE POLICY "adoration_sessions_select" ON public.adoration_sessions
  FOR SELECT USING (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "adoration_sessions_insert" ON public.adoration_sessions;
CREATE POLICY "adoration_sessions_insert" ON public.adoration_sessions
  FOR INSERT WITH CHECK (user_id = (SELECT auth.uid()));
