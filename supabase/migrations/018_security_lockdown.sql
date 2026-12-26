-- ============================================================================
-- MIGRATION 018: Close unsafe access and add missing columns/tables
-- Run in: Supabase SQL Editor. Safe to run more than once.
--
-- Deploy the matching app code FIRST: the old code writes some of these tables
-- straight from the browser, which this migration stops.
--
-- The server uses the secret key, which bypasses RLS, so API routes keep working.
-- ============================================================================

begin;

-- 1. Phone codes: were readable and writable by anyone with the public key.
drop policy if exists "Anyone can insert phone verification" on public.phone_verifications;
drop policy if exists "Anyone can read own phone verification" on public.phone_verifications;
drop policy if exists "Anyone can update own phone verification" on public.phone_verifications;
alter table public.phone_verifications enable row level security;
revoke all on public.phone_verifications from anon, authenticated;

-- 2. Profiles: only public columns are readable, and nothing is writable, from the browser.
drop policy if exists "Users can update own profile" on public.profiles;
revoke all on public.profiles from anon, authenticated;
grant select (
  id, full_name, avatar_url, role, area, city, state,
  is_nin_verified, is_bvn_verified, rating, review_count,
  completed_deals, response_rate, created_at
) on public.profiles to anon, authenticated;

-- 3. Wallets and ledger: users could set their own balance. Now read-only for the owner.
drop policy if exists "Users can insert own wallet" on public.wallets;
drop policy if exists "Users can update own wallet" on public.wallets;
drop policy if exists "Users can insert own ledger entries" on public.ledger_transactions;

-- 4. Listings, offers, messages, reviews: all writes go through the API, which enforces the rules.
drop policy if exists "Sellers can create listings" on public.listings;
drop policy if exists "Sellers can update own listings" on public.listings;
drop policy if exists "Buyers can make offers" on public.offers;
drop policy if exists "Participants can update offers" on public.offers;
drop policy if exists "Participants can send offer messages" on public.offer_messages;
drop policy if exists "Authenticated users can insert reviews" on public.reviews;

-- 5. "Service role" policies that actually applied to everyone.
drop policy if exists "Service role can insert strikes" on public.strikes;
drop policy if exists "Service role can insert notifications" on public.notifications;
drop policy if exists "Service role can insert analytics events" on public.analytics_events;
drop policy if exists "Service role can upsert daily metrics" on public.daily_metrics;
drop policy if exists "Service role can upsert hourly metrics" on public.hourly_metrics;

-- 6. Strike reasons are visible only to the seller concerned.
drop policy if exists "Anyone can read strikes" on public.strikes;
drop policy if exists "Sellers can read own strikes" on public.strikes;
create policy "Sellers can read own strikes" on public.strikes
  for select using (auth.uid() = seller_id);

-- 7. Push subscriptions: rows without an owner were open to anyone.
drop policy if exists "Users can manage own push subscription" on public.push_subscriptions;
create policy "Users can manage own push subscription" on public.push_subscriptions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 8. Privileged metric functions must not be callable from the browser.
do $$
declare fn regprocedure;
begin
  for fn in
    select p.oid::regprocedure from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname in ('upsert_daily_metric', 'upsert_hourly_metric')
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', fn);
  end loop;
end $$;

-- 9. Columns the app uses that were missing.
alter table public.notifications add column if not exists updated_at timestamptz;

-- 10. Disputes.
create table if not exists public.disputes (
  id uuid primary key default gen_random_uuid(),
  offer_id uuid not null references public.offers(id) on delete cascade,
  opened_by uuid not null references public.profiles(id) on delete cascade,
  reason text not null,
  status text not null default 'under_review'
    check (status in ('under_review', 'resolved_buyer', 'resolved_seller')),
  admin_note text,
  resolved_by uuid references public.profiles(id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index if not exists idx_disputes_one_open_per_offer
  on public.disputes(offer_id) where status = 'under_review';
alter table public.disputes enable row level security;
revoke all on public.disputes from anon, authenticated;

commit;

-- 11. One account per NIN and per BVN (the app stores a keyed hash, never the number).
do $$ begin
  create unique index if not exists idx_profiles_nin_unique on public.profiles(nin) where nin is not null;
  create unique index if not exists idx_profiles_bvn_unique on public.profiles(bvn) where bvn is not null;
exception when unique_violation then
  raise warning 'Duplicate NIN/BVN values exist; clean them up and re-run section 11.';
end $$;

notify pgrst, 'reload schema';
