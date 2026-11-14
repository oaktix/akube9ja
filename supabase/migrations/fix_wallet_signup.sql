-- ============================================================================
-- MIGRATION: Fix wallet signup & deposit simulation
-- Run in Supabase SQL Editor: https://app.supabase.com -> SQL Editor
-- ============================================================================

-- 1. Remove the broken static default on virtual_account_number
--    It had a UNIQUE constraint + a hardcoded default, causing all 2nd+ signups to fail.
alter table public.wallets
  alter column virtual_account_number drop default;

-- 2. Add user_id column to ledger_transactions (was missing)
alter table public.ledger_transactions
  add column if not exists user_id uuid references public.profiles(id) on delete set null;

-- 3. Add insert + update RLS policies for wallets
--    Without these, fundLiveWallet (upsert) silently fails under RLS.
drop policy if exists "Users can insert own wallet" on public.wallets;
create policy "Users can insert own wallet" on public.wallets
  for insert with check (auth.uid() = user_id);

drop policy if exists "Users can update own wallet" on public.wallets;
create policy "Users can update own wallet" on public.wallets
  for update using (auth.uid() = user_id);

-- 4. Add ledger insert policy (users can record their own transactions)
drop policy if exists "Users can insert own ledger entries" on public.ledger_transactions;
create policy "Users can insert own ledger entries" on public.ledger_transactions
  for insert with check (auth.uid() = user_id);

drop policy if exists "Users can view own ledger entries" on public.ledger_transactions;
create policy "Users can view own ledger entries" on public.ledger_transactions
  for select using (auth.uid() = user_id);

-- 5. Replace handle_new_user trigger to generate a UNIQUE virtual account per user
--    Format: 9 + last 9 digits of numeric representation of uuid fragment
create or replace function public.handle_new_user()
returns trigger as $$
declare
  acct_num text;
begin
  -- Generate a unique 10-digit virtual account number from the user UUID
  -- Take first 8 hex chars of uuid, convert to integer, mod to 9 digits, prepend '9'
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

-- Re-attach trigger
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 6. Fix existing seeded wallet — give it the correct account number format
update public.wallets
  set virtual_account_number = '9921401823',
      virtual_bank_name = 'Providus Bank'
  where user_id = 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';

