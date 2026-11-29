-- Create analytics tables for Akube9ja admin command center
-- Tracks raw events and pre-aggregated daily/hourly metrics for robust admin dashboards

-- ============================================================================
-- 1. ANALYTICS EVENTS (raw event log)
-- ============================================================================
create table if not exists public.analytics_events (
  id uuid primary key default gen_random_uuid(),
  event_type text not null,
  entity_type text not null,
  entity_id uuid,
  user_id uuid references public.profiles(id) on delete set null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Indexes for fast querying
create index if not exists idx_analytics_events_event_type on public.analytics_events(event_type);
create index if not exists idx_analytics_events_entity_type on public.analytics_events(entity_type);
create index if not exists idx_analytics_events_user_id on public.analytics_events(user_id);
create index if not exists idx_analytics_events_created_at on public.analytics_events(created_at desc);
create index if not exists idx_analytics_events_entity on public.analytics_events(entity_type, entity_id);

-- Enable Row Level Security
alter table public.analytics_events enable row level security;

-- Admins can read all analytics events
create policy "Admins can view all analytics events"
  on public.analytics_events for select
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'admin'
    )
  );

-- Service role can insert analytics events (used from API routes via admin client)
create policy "Service role can insert analytics events"
  on public.analytics_events for insert
  with check (true);

-- ============================================================================
-- 2. DAILY METRICS (pre-aggregated daily rollups)
-- ============================================================================
create table if not exists public.daily_metrics (
  id uuid primary key default gen_random_uuid(),
  metric_date date not null,
  metric_name text not null,
  metric_value bigint not null default 0,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- One row per date + metric name
create unique index if not exists idx_daily_metrics_date_name
  on public.daily_metrics(metric_date, metric_name);

create index if not exists idx_daily_metrics_date on public.daily_metrics(metric_date);
create index if not exists idx_daily_metrics_name on public.daily_metrics(metric_name);

alter table public.daily_metrics enable row level security;

create policy "Admins can view daily metrics"
  on public.daily_metrics for select
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'admin'
    )
  );

create policy "Service role can upsert daily metrics"
  on public.daily_metrics for all
  with check (true);

-- Auto-update timestamp
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists set_daily_metrics_updated_at on public.daily_metrics;
create trigger set_daily_metrics_updated_at before update on public.daily_metrics
  for each row execute procedure public.set_updated_at();

-- ============================================================================
-- 3. HOURLY METRICS (pre-aggregated hourly rollups for near-real-time dashboards)
-- ============================================================================
create table if not exists public.hourly_metrics (
  id uuid primary key default gen_random_uuid(),
  metric_hour timestamptz not null,
  metric_name text not null,
  metric_value bigint not null default 0,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists idx_hourly_metrics_hour_name
  on public.hourly_metrics(metric_hour, metric_name);

create index if not exists idx_hourly_metrics_hour on public.hourly_metrics(metric_hour);
create index if not exists idx_hourly_metrics_name on public.hourly_metrics(metric_name);

alter table public.hourly_metrics enable row level security;

create policy "Admins can view hourly metrics"
  on public.hourly_metrics for select
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'admin'
    )
  );

create policy "Service role can upsert hourly metrics"
  on public.hourly_metrics for all
  with check (true);

drop trigger if exists set_hourly_metrics_updated_at on public.hourly_metrics;
create trigger set_hourly_metrics_updated_at before update on public.hourly_metrics
  for each row execute procedure public.set_updated_at();

-- ============================================================================
-- 4. HELPER: Upsert daily metric (idempotent)
-- ============================================================================
create or replace function public.upsert_daily_metric(
  p_metric_date date,
  p_metric_name text,
  p_metric_value bigint,
  p_metadata jsonb
)
returns void as $$
begin
  insert into public.daily_metrics (metric_date, metric_name, metric_value, metadata)
  values (p_metric_date, p_metric_name, p_metric_value, p_metadata)
  on conflict (metric_date, metric_name)
  do update set
    metric_value = public.daily_metrics.metric_value + excluded.metric_value,
    metadata = excluded.metadata,
    updated_at = now();
end;
$$ language plpgsql security definer;

-- ============================================================================
-- 5. HELPER: Upsert hourly metric (idempotent)
-- ============================================================================
create or replace function public.upsert_hourly_metric(
  p_metric_hour timestamptz,
  p_metric_name text,
  p_metric_value bigint,
  p_metadata jsonb
)
returns void as $$
begin
  insert into public.hourly_metrics (metric_hour, metric_name, metric_value, metadata)
  values (p_metric_hour, p_metric_name, p_metric_value, p_metadata)
  on conflict (metric_hour, metric_name)
  do update set
    metric_value = public.hourly_metrics.metric_value + excluded.metric_value,
    metadata = excluded.metadata,
    updated_at = now();
end;
$$ language plpgsql security definer;
