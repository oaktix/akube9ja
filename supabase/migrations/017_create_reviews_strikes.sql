-- Add review, strike, and ban support to Akube9ja profiles table

-- ============================================================================
-- 1. PROFILES: Add strike/ban columns
-- ============================================================================
alter table public.profiles add column if not exists strikes int not null default 0;
alter table public.profiles add column if not exists is_banned boolean not null default false;
alter table public.profiles add column if not exists banned_at timestamptz;
alter table public.profiles add column if not exists ban_reason text;

create index if not exists idx_profiles_is_banned on public.profiles(is_banned);
create index if not exists idx_profiles_strikes on public.profiles(strikes);

-- Add cancellation_reason to offers table
alter table public.offers add column if not exists cancellation_reason text;

-- ============================================================================
-- 2. REVIEWS TABLE (one review per reviewer per transaction)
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

-- One review per reviewer per offer (prevents duplicate reviews for same transaction)
create unique index if not exists idx_reviews_offer_reviewer_unique
  on public.reviews(offer_id, reviewer_id);

create index if not exists idx_reviews_reviewee on public.reviews(reviewee_id);
create index if not exists idx_reviews_offer on public.reviews(offer_id);
create index if not exists idx_reviews_created_at on public.reviews(created_at desc);

-- Enable Row Level Security
alter table public.reviews enable row level security;

-- Anyone can read reviews (public reputation)
create policy "Anyone can read reviews"
  on public.reviews for select
  using (true);

-- Authenticated users can insert a review (RLS will enforce business rules in API)
create policy "Authenticated users can insert reviews"
  on public.reviews for insert
  with check (auth.uid() = reviewer_id);

-- Reviewers can update their own review within a short window (optional; we keep one-off non-editable)
-- Disabled per product requirement: reviews are non-editable once submitted.

-- ============================================================================
-- 3. STRIKES TABLE (tracks strikes against sellers)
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

-- Anyone can read strikes (transparency for buyers)
create policy "Anyone can read strikes"
  on public.strikes for select
  using (true);

-- Service role can insert strikes (admin/system only)
create policy "Service role can insert strikes"
  on public.strikes for insert
  with check (true);
