-- ============================================================================
-- MIGRATION 019: Notification preferences and saved items
-- Run in: Supabase SQL Editor, after 018. Safe to run more than once.
-- ============================================================================

begin;

-- 1. Which alerts each user wants. Security codes ignore these.
alter table public.profiles
  add column if not exists notify_push boolean not null default true,
  add column if not exists notify_whatsapp boolean not null default true,
  add column if not exists notify_email boolean not null default true;

-- 2. Saved items. Only the server reads and writes this table.
create table if not exists public.saved_items (
  user_id uuid not null references public.profiles(id) on delete cascade,
  listing_id uuid not null references public.listings(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);
create index if not exists idx_saved_items_listing on public.saved_items(listing_id);
alter table public.saved_items enable row level security;
revoke all on public.saved_items from anon, authenticated;

-- 3. Keep listings.saves in step with saved_items.
create or replace function public.sync_listing_saves() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    update public.listings set saves = saves + 1 where id = new.listing_id;
  else
    update public.listings set saves = greatest(saves - 1, 0) where id = old.listing_id;
  end if;
  return null;
end $$;
revoke execute on function public.sync_listing_saves() from public, anon, authenticated;

drop trigger if exists trg_sync_listing_saves on public.saved_items;
create trigger trg_sync_listing_saves
  after insert or delete on public.saved_items
  for each row execute function public.sync_listing_saves();

commit;

notify pgrst, 'reload schema';
