-- Create in-app notifications table for Akube9ja
-- Supports offer updates, bidding alerts, item-sold reports, and system messages

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null check (type in (
    'offer_made',
    'offer_accepted',
    'offer_countered',
    'offer_rejected',
    'offer_cancelled',
    'higher_bid',
    'item_sold',
    'escrow_funded',
    'in_collection',
    'transaction_completed',
    'review_requested',
    'system_message'
  )),
  title text not null,
  body text not null,
  data jsonb default '{}'::jsonb,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

-- Indexes for fast user-scoped reads and unread filtering
create index if not exists idx_notifications_user_id on public.notifications(user_id);
create index if not exists idx_notifications_user_read on public.notifications(user_id, read);
create index if not exists idx_notifications_created_at on public.notifications(created_at desc);

-- Enable Row Level Security
alter table public.notifications enable row level security;

-- Users can only read their own notifications
create policy "Users can view their own notifications"
  on public.notifications for select
  using (auth.uid() = user_id);

-- Users can update (mark read) their own notifications
create policy "Users can update their own notifications"
  on public.notifications for update
  using (auth.uid() = user_id);

-- Service role can insert notifications (used from API routes via admin client)
create policy "Service role can insert notifications"
  on public.notifications for insert
  with check (true);
