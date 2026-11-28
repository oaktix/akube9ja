-- ============================================================================
-- MIGRATION: Add date_of_birth column to profiles
-- Run this ONCE in Supabase SQL Editor: https://app.supabase.com -> SQL Editor
-- ============================================================================

alter table public.profiles
  add column if not exists date_of_birth text;

-- Index for faster lookups
create index if not exists idx_profiles_date_of_birth on public.profiles(date_of_birth);
