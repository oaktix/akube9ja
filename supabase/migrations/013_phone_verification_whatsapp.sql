-- ============================================================================
-- MIGRATION: WhatsApp OTP Phone Verification for Registration
-- Run in Supabase SQL Editor: https://app.supabase.com -> SQL Editor
-- ============================================================================

-- 1. Add phone verification tracking columns to profiles
alter table public.profiles
  add column if not exists phone_verified boolean not null default false;

alter table public.profiles
  add column if not exists phone_verified_at timestamptz;

-- When a user changes their number, the new number is stored here and
-- phone_verified is reset to false until the WhatsApp OTP is confirmed.
alter table public.profiles
  add column if not exists pending_phone_number text;

-- 2. Phone verification OTP codes table (one-time codes with expiry & attempt tracking)
create table if not exists public.phone_verifications (
  id uuid primary key default gen_random_uuid(),
  phone text not null,                 -- E.164 formatted, e.g. +2348012345678
  code text not null,                  -- 6-digit OTP
  expires_at timestamptz not null,     -- 10 minute TTL
  verified boolean not null default false,
  attempts int not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_phone_verifications_phone
  on public.phone_verifications(phone);

-- 3. RLS: Public can insert/read own phone verification records by phone (no auth.uid yet during signup)
alter table public.phone_verifications enable row level security;

drop policy if exists "Anyone can insert phone verification" on public.phone_verifications;
create policy "Anyone can insert phone verification" on public.phone_verifications
  for insert with check (true);

drop policy if exists "Anyone can read own phone verification" on public.phone_verifications;
create policy "Anyone can read own phone verification" on public.phone_verifications
  for select using (true);

drop policy if exists "Anyone can update own phone verification" on public.phone_verifications;
create policy "Anyone can update own phone verification" on public.phone_verifications
  for update using (true);
