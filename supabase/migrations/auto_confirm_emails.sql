-- ============================================================================
-- MIGRATION: Auto-Confirm All User Emails (No Email Gate)
--
-- 1. Updates all existing unconfirmed accounts in auth.users
-- 2. Sets up a trigger to auto-confirm all new signups
--
-- Run in: Supabase SQL Editor (app.supabase.com -> SQL Editor -> New Query)
-- ============================================================================

-- 1. Auto-confirm any existing registered user
update auth.users
set email_confirmed_at = coalesce(email_confirmed_at, now())
where email_confirmed_at is null;

-- 2. Function to auto-populate email_confirmed_at on signup
create or replace function public.auto_confirm_user_email()
returns trigger as $$
begin
  if new.email_confirmed_at is null then
    new.email_confirmed_at := now();
  end if;
  return new;
end;
$$ language plpgsql security definer;

-- 3. Attach trigger before insert on auth.users
drop trigger if exists on_auth_user_auto_confirm on auth.users;
create trigger on_auth_user_auto_confirm
  before insert on auth.users
  for each row execute procedure public.auto_confirm_user_email();

raise notice 'Email auto-confirmation trigger installed successfully.';

