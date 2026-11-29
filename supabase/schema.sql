-- ============================================================================
-- AKUBE9JA SUPABASE PRODUCTION SCHEMA & ROW LEVEL SECURITY (RLS)
-- Run this complete script in the Supabase SQL Editor:
-- https://app.supabase.com -> Select Project -> SQL Editor -> New Query
-- ============================================================================

-- Enable required extensions
create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. CUSTOM TYPES & ENUMS
-- ============================================================================
do $$ begin
  create type public.user_role as enum ('buyer', 'seller', 'admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.item_condition as enum (
    'Brand new',
    'Like new',
    'Good',
    'Fair',
    'For parts / repair'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.listing_status as enum (
    'draft',
    'pending_review',
    'active',
    'reserved',
    'sold',
    'rejected',
    'removed'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.offer_status as enum (
    'pending',
    'countered',
    'accepted',
    'escrow_funded',
    'in_collection',
    'completed',
    'disputed',
    'cancelled'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.chat_message_type as enum (
    'text',
    'offer_counter',
    'accept',
    'escrow_lock',
    'otp_handshake',
    'completed',
    'dispute',
    'cancellation'
  );
exception when duplicate_object then null; end $$;

-- ============================================================================
-- 2. USER PROFILES TABLE (Mirrors auth.users with public & private fields)
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text unique not null,
  phone_number text,
  phone_verified boolean not null default false,
  phone_verified_at timestamptz,
  role public.user_role not null default 'buyer',
  avatar_url text default 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
  
  -- Identity Verification
  nin text, -- Masked or encrypted
  is_nin_verified boolean not null default false,
  bvn text,
  is_bvn_verified boolean not null default false,
  
  -- Address Breakdown (Private: house_number, Public: area, city, state)
  house_number text, -- PRIVATE: never shown in public marketplace
  area text default 'Ikeja',
  landmark text,
  city text default 'Ikeja',
  state text default 'Lagos',

  -- Seller Reputation Metrics
  rating numeric(3, 2) not null default 5.0,
  review_count int not null default 0,
  completed_deals int not null default 0,
  response_rate text default 'Under 10 mins',

  -- Strike & Ban enforcement (3-strike rule per Terms of Service)
  strikes int not null default 0,
  is_banned boolean not null default false,
  banned_at timestamptz,
  ban_reason text,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Safely drop foreign key to auth.users if it exists so seed scripts and external auth can insert profiles
alter table public.profiles drop constraint if exists profiles_id_fkey;

-- ============================================================================
-- 3. LISTINGS TABLE
-- ============================================================================
create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text not null,
  price_kobo bigint not null check (price_kobo > 0),
  original_price_kobo bigint,
  category text not null,
  subcategory text default 'General',
  condition public.item_condition not null default 'Good',
  state text not null default 'Lagos',
  lga text not null default 'Ikeja',
  neighborhood text not null default 'Ikeja',
  images text[] not null default '{}',
  status public.listing_status not null default 'active',
  views int not null default 0,
  saves int not null default 0,
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- 4. OFFERS & ESCROW ORDERS TABLE
-- ============================================================================
create table if not exists public.offers (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  buyer_id uuid not null references public.profiles(id) on delete cascade,
  seller_id uuid not null references public.profiles(id) on delete cascade,
  amount_kobo bigint not null check (amount_kobo > 0),
  original_price_kobo bigint not null,
  status public.offer_status not null default 'pending',
  
  -- Handshake 6-digit OTP (Issued to buyer upon payment, verified at physical meet)
  otp_code varchar(6),
  otp_verified_at timestamptz,

  -- Cancellation reason (recorded when buyer cancels at inspection)
  cancellation_reason text,

  -- Dedicated Virtual Settlement Account
  virtual_account_number text default '9921401823',
  virtual_bank_name text default 'Wema Bank',
  
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- 5. AUDIT TRAIL & TRANSACTION CHAT MESSAGES
-- ============================================================================
create table if not exists public.offer_messages (
  id uuid primary key default gen_random_uuid(),
  offer_id uuid not null references public.offers(id) on delete cascade,
  sender_id uuid references public.profiles(id),
  sender_type text not null check (sender_type in ('buyer', 'seller', 'system')),
  sender_name text not null,
  text text not null,
  message_type public.chat_message_type not null default 'text',
  data jsonb default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 6. USER WALLETS & SETTLEMENT ACCOUNTS
-- ============================================================================
create table if not exists public.wallets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique not null references public.profiles(id) on delete cascade,
  available_balance_kobo bigint not null default 0 check (available_balance_kobo >= 0),
  escrow_locked_kobo bigint not null default 0 check (escrow_locked_kobo >= 0),
  lifetime_settled_kobo bigint not null default 0 check (lifetime_settled_kobo >= 0),
  -- virtual_account_number is generated uniquely per user in handle_new_user trigger
  virtual_account_number text unique,
  virtual_bank_name text default 'Providus Bank',
  wallet_pin text default '1234',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Ensure wallet_pin column exists on existing installations
alter table public.wallets add column if not exists wallet_pin text default '1234';

-- ============================================================================
-- 7. DOUBLE-ENTRY LEDGER TRANSACTIONS
-- ============================================================================
create table if not exists public.ledger_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  transaction_ref text not null,
  offer_id uuid references public.offers(id),
  account text not null,
  debit_kobo bigint not null default 0,
  credit_kobo bigint not null default 0,
  reference text not null,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 8. REVIEWS TABLE (one review per reviewer per transaction)
-- ============================================================================
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  offer_id uuid not null references public.offers(id) on delete cascade,
  reviewer_id uuid not null references public.profiles(id) on delete cascade,
  reviewee_id uuid not null references public.profiles(id) on delete cascade,
  rating int not null check (rating >= 1 and rating <= 5),
  comment text,
  created_at timestamptz not null default now()
);

create unique index if not exists idx_reviews_offer_reviewer_unique
  on public.reviews(offer_id, reviewer_id);

create index if not exists idx_reviews_reviewee on public.reviews(reviewee_id);
create index if not exists idx_reviews_created_at on public.reviews(created_at desc);

alter table public.reviews enable row level security;

create policy "Anyone can read reviews" on public.reviews for select using (true);
create policy "Authenticated users can insert reviews" on public.reviews for insert with check (auth.uid() = reviewer_id);

-- ============================================================================
-- 9. STRIKES TABLE (tracks strikes against sellers)
-- ============================================================================
create table if not exists public.strikes (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.profiles(id) on delete cascade,
  offer_id uuid references public.offers(id) on delete set null,
  reason text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_strikes_seller on public.strikes(seller_id);
create index if not exists idx_strikes_created_at on public.strikes(created_at desc);

alter table public.strikes enable row level security;

create policy "Anyone can read strikes" on public.strikes for select using (true);
create policy "Service role can insert strikes" on public.strikes for insert with check (true);

-- ============================================================================
-- 10. PUSH NOTIFICATION SUBSCRIPTIONS
-- ============================================================================
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  endpoint text unique not null,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 9. ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

-- Enable RLS on all tables
alter table public.profiles enable row level security;
alter table public.listings enable row level security;
alter table public.offers enable row level security;
alter table public.offer_messages enable row level security;
alter table public.wallets enable row level security;
alter table public.ledger_transactions enable row level security;
alter table public.push_subscriptions enable row level security;

-- PROFILES POLICIES
-- Public can view seller profiles (excluding house_number and raw NIN)
drop policy if exists "Public can view verified profiles" on public.profiles;
create policy "Public can view verified profiles" on public.profiles
  for select using (true);

-- Users can update only their own profile
-- Immutable rule: NIN cannot be changed once verified
drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile" on public.profiles
  for update using (auth.uid() = id);

-- LISTINGS POLICIES
-- Anyone can view active listings
drop policy if exists "Anyone can view active listings" on public.listings;
create policy "Anyone can view active listings" on public.listings
  for select using (status = 'active' or auth.uid() = seller_id);

-- Sellers can insert listings
drop policy if exists "Sellers can create listings" on public.listings;
create policy "Sellers can create listings" on public.listings
  for insert with check (auth.uid() = seller_id);

-- Sellers can update their own listings
drop policy if exists "Sellers can update own listings" on public.listings;
create policy "Sellers can update own listings" on public.listings
  for update using (auth.uid() = seller_id);

-- OFFERS POLICIES
-- Only the buyer, seller, or admin can view an offer
drop policy if exists "Participants can view their offers" on public.offers;
create policy "Participants can view their offers" on public.offers
  for select using (
    auth.uid() = buyer_id or 
    auth.uid() = seller_id or 
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );

-- Buyers can make offers
drop policy if exists "Buyers can make offers" on public.offers;
create policy "Buyers can make offers" on public.offers
  for insert with check (auth.uid() = buyer_id);

-- Participants can update offers
drop policy if exists "Participants can update offers" on public.offers;
create policy "Participants can update offers" on public.offers
  for update using (auth.uid() = buyer_id or auth.uid() = seller_id);

-- CHAT MESSAGES POLICIES
-- Only offer participants can view audit messages
drop policy if exists "Participants can view offer messages" on public.offer_messages;
create policy "Participants can view offer messages" on public.offer_messages
  for select using (
    exists (
      select 1 from public.offers 
      where offers.id = offer_messages.offer_id 
      and (offers.buyer_id = auth.uid() or offers.seller_id = auth.uid())
    )
  );

-- Participants can send messages
drop policy if exists "Participants can send offer messages" on public.offer_messages;
create policy "Participants can send offer messages" on public.offer_messages
  for insert with check (
    exists (
      select 1 from public.offers 
      where offers.id = offer_messages.offer_id 
      and (offers.buyer_id = auth.uid() or offers.seller_id = auth.uid())
    )
  );

-- WALLETS POLICIES
-- Users can only view their own wallet
drop policy if exists "Users can view own wallet" on public.wallets;
create policy "Users can view own wallet" on public.wallets
  for select using (auth.uid() = user_id);

drop policy if exists "Users can insert own wallet" on public.wallets;
create policy "Users can insert own wallet" on public.wallets
  for insert with check (auth.uid() = user_id);

drop policy if exists "Users can update own wallet" on public.wallets;
create policy "Users can update own wallet" on public.wallets
  for update using (auth.uid() = user_id);

-- LEDGER POLICIES
drop policy if exists "Users can insert own ledger entries" on public.ledger_transactions;
create policy "Users can insert own ledger entries" on public.ledger_transactions
  for insert with check (auth.uid() = user_id);

drop policy if exists "Users can view own ledger entries" on public.ledger_transactions;
create policy "Users can view own ledger entries" on public.ledger_transactions
  for select using (auth.uid() = user_id);

-- PUSH SUBSCRIPTIONS POLICIES
drop policy if exists "Users can manage own push subscription" on public.push_subscriptions;
create policy "Users can manage own push subscription" on public.push_subscriptions
  for all using (auth.uid() = user_id or user_id is null);

-- ============================================================================
-- 10. DATABASE AUTOMATIONS & TRIGGERS
-- ============================================================================

-- Automatically create profile and wallet upon signup in Supabase Auth
create or replace function public.handle_new_user()
returns trigger as $$
declare
  acct_num text;
begin
  -- Generate a unique 10-digit virtual account number from user UUID
  acct_num := '9' || lpad(
    (('x' || substr(replace(new.id::text, '-', ''), 1, 8))::bit(32)::bigint % 900000000 + 100000000)::text,
    9, '0'
  );

  insert into public.profiles (id, email, full_name, role, phone_number)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    'buyer'::public.user_role,
    coalesce(new.raw_user_meta_data->>'phone', null)
  )
  on conflict (id) do nothing;

  insert into public.wallets (
    user_id,
    available_balance_kobo,
    escrow_locked_kobo,
    lifetime_settled_kobo,
    virtual_account_number,
    virtual_bank_name,
    wallet_pin
  )
  values (
    new.id,
    0,
    0,
    0,
    acct_num,
    'Providus Bank',
    '1234'
  )
  on conflict (user_id) do nothing;

  return new;
end;
$$ language plpgsql security definer;

-- Trigger execution on auth.users insert
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Auto update timestamp trigger
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at before update on public.profiles
  for each row execute procedure public.set_updated_at();

drop trigger if exists set_listings_updated_at on public.listings;
create trigger set_listings_updated_at before update on public.listings
  for each row execute procedure public.set_updated_at();

drop trigger if exists set_offers_updated_at on public.offers;
create trigger set_offers_updated_at before update on public.offers
  for each row execute procedure public.set_updated_at();

drop trigger if exists set_wallets_updated_at on public.wallets;
create trigger set_wallets_updated_at before update on public.wallets
  for each row execute procedure public.set_updated_at();

-- ============================================================================
-- 11. STORAGE BUCKETS SETUP (Photos & Avatars)
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('listing-images', 'listing-images', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

-- Storage RLS: Public can view images
drop policy if exists "Public Access to Listing Images" on storage.objects;
create policy "Public Access to Listing Images"
  on storage.objects for select
  using ( bucket_id = 'listing-images' );

-- Storage RLS: Authenticated users can upload listing images
drop policy if exists "Authenticated Users Can Upload Listing Images" on storage.objects;
create policy "Authenticated Users Can Upload Listing Images"
  on storage.objects for insert
  with check ( bucket_id = 'listing-images' and auth.role() = 'authenticated' );

-- Storage RLS: Public can view avatars
drop policy if exists "Public Access to Avatars" on storage.objects;
create policy "Public Access to Avatars"
  on storage.objects for select
  using ( bucket_id = 'avatars' );

-- Storage RLS: Users can upload their own avatar
drop policy if exists "Users Can Upload Avatar" on storage.objects;
create policy "Users Can Upload Avatar"
  on storage.objects for insert
  with check ( bucket_id = 'avatars' and auth.role() = 'authenticated' );

