-- ============================================================================
-- MIGRATION: Revoke all existing NIN verification status
-- Run this ONCE in Supabase SQL Editor: https://app.supabase.com -> SQL Editor
-- This forces all accounts to re-verify their NIN via Zeeh Africa KYC.
-- ============================================================================

update public.profiles
  set is_nin_verified = false,
      nin = null,
      updated_at = now()
where is_nin_verified = true;
