-- ============================================================
-- 010: Security Hardening — Scoped RLS & Needs Integrity Guard
-- Run in Supabase SQL Editor after 009_performance_indexes.sql
-- ============================================================

-- 1. Tighten transactions INSERT policy so users can only log their own rows
DROP POLICY IF EXISTS "transactions_insert" ON public.transactions;
CREATE POLICY "transactions_insert" ON public.transactions
  FOR INSERT WITH CHECK (user_id = (SELECT auth.uid()));

-- 2. Scope needs UPDATE policy to owners or pending requests only
DROP POLICY IF EXISTS "needs_update_any" ON public.needs;
CREATE POLICY "needs_update_scoped" ON public.needs
  FOR UPDATE USING (
    user_id = (SELECT auth.uid())
    OR status = 'pending'
  );

-- 3. Prevent non-owners from tampering with another user's intention/user_id on needs
CREATE OR REPLACE FUNCTION public.protect_needs_columns()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF (SELECT auth.uid()) IS NOT NULL AND OLD.user_id <> (SELECT auth.uid()) THEN
    IF NEW.intention IS DISTINCT FROM OLD.intention
      OR NEW.user_id IS DISTINCT FROM OLD.user_id
      OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
      RAISE EXCEPTION 'Only the request author may edit the intention text.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_needs_columns ON public.needs;
CREATE TRIGGER trg_protect_needs_columns
  BEFORE UPDATE ON public.needs
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_needs_columns();

-- 4. Index for the "My Requests" tab on the Needs Wall
CREATE INDEX IF NOT EXISTS needs_user_created_idx
  ON public.needs (user_id, created_at DESC);
