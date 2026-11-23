-- Add counter_amount_kobo column to offers table for persistent counter-offer amounts
alter table public.offers add column if not exists counter_amount_kobo bigint;
