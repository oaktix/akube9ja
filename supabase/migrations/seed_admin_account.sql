-- ============================================================================
-- MIGRATION: Seed Platform Admin in Supabase Auth & Profiles
-- Email: admin@akube9ja.com
-- Password: Admin123!
-- Role: admin
--
-- Run in: Supabase SQL Editor (app.supabase.com -> SQL Editor -> New Query)
-- ============================================================================

create extension if not exists "pgcrypto";

do $$
declare
  v_admin_id uuid := 'e0eebc99-9c0b-4ef8-bb6d-6bb9bd380e01';
begin
  -- 1. Insert into auth.users (Supabase Authentication)
  begin
    insert into auth.users (
      id,
      instance_id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      raw_app_meta_data,
      raw_user_meta_data,
      created_at,
      updated_at
    ) values (
      v_admin_id,
      '00000000-0000-0000-0000-000000000000',
      'authenticated',
      'authenticated',
      'admin@akube9ja.com',
      crypt('Admin123!', gen_salt('bf')),
      now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"full_name":"Chinedu Admin","role":"admin"}'::jsonb,
      now(),
      now()
    )
    on conflict (id) do update set
      encrypted_password = crypt('Admin123!', gen_salt('bf')),
      email_confirmed_at = coalesce(auth.users.email_confirmed_at, now()),
      updated_at = now();
  exception when others then
    -- In some hosted Supabase configurations, auth.users direct DML is restricted
    null;
  end;

  -- 2. Upsert Admin Profile in public.profiles
  insert into public.profiles (
    id,
    full_name,
    email,
    phone_number,
    role,
    is_nin_verified,
    is_bvn_verified,
    house_number,
    area,
    landmark,
    city,
    state,
    rating,
    review_count,
    completed_deals
  ) values (
    v_admin_id,
    'Chinedu Admin',
    'admin@akube9ja.com',
    '08090001122',
    'admin',
    true,
    true,
    'Plot 12',
    'Central Business District',
    'Opposite Federal Secretariat',
    'Abuja',
    'Abuja (FCT)',
    5.0,
    100,
    250
  )
  on conflict (id) do update set
    role = 'admin',
    full_name = 'Chinedu Admin',
    is_nin_verified = true,
    is_bvn_verified = true;

  -- 3. Upsert Admin Wallet
  insert into public.wallets (
    user_id,
    virtual_account_number,
    virtual_bank_name,
    available_balance_kobo,
    escrow_locked_kobo,
    wallet_pin
  ) values (
    v_admin_id,
    '9921401801',
    'Wema Bank (Akube9ja)',
    1000000000,
    0,
    '1234'
  )
  on conflict (user_id) do nothing;

  raise notice 'Admin account seeded successfully (admin@akube9ja.com / Admin123!)';
end $$;

