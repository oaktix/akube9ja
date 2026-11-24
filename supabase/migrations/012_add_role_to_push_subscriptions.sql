-- Add role column to push_subscriptions for role-aware push notifications
alter table public.push_subscriptions add column if not exists role text;

-- Index for role-based filtering
create index if not exists idx_push_subscriptions_role on public.push_subscriptions(role);
