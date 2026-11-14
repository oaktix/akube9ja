-- ============================================================================
-- AKUBE9JA SUPABASE INITIAL SEED DATA
-- Run in Supabase SQL Editor to populate verified listings & seller profiles
-- ============================================================================

-- 1. Ensure foreign key constraint does not block demo/seed profile
alter table public.profiles drop constraint if exists profiles_id_fkey;

do $$
declare
  demo_user_id uuid := 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';
begin
  -- 2. Create Demo User in auth.users if not present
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
      demo_user_id,
      '00000000-0000-0000-0000-000000000000',
      'authenticated',
      'authenticated',
      'emeka.okafor@akube9ja.com',
      '$2a$10$wN1kF9j3jN0Oq1XQGjXnEe4VnS8Zg5jVqL1kF9j3jN0Oq1XQGjXnE',
      now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"full_name":"Emeka Okafor","role":"seller"}'::jsonb,
      now(),
      now()
    ) on conflict (id) do nothing;
  exception when others then
    -- If auth.users schema access is restricted, continue safely
    null;
  end;

  -- 3. Upsert Demo Verified Seller Profile
  insert into public.profiles (
    id, full_name, email, phone_number, role, is_nin_verified, is_bvn_verified,
    house_number, area, landmark, city, state, rating, review_count, completed_deals
  ) values (
    demo_user_id,
    'Emeka Okafor',
    'emeka.okafor@akube9ja.com',
    '08023456789',
    'seller',
    true,
    true,
    'Block 4',
    'Computer Village, Ikeja',
    'Behind Slot Hub',
    'Ikeja',
    'Lagos',
    4.9,
    18,
    24
  ) on conflict (id) do update set
    full_name = excluded.full_name,
    phone_number = excluded.phone_number,
    role = excluded.role,
    is_nin_verified = excluded.is_nin_verified,
    is_bvn_verified = excluded.is_bvn_verified,
    house_number = excluded.house_number,
    area = excluded.area,
    landmark = excluded.landmark,
    city = excluded.city,
    state = excluded.state,
    rating = excluded.rating,
    review_count = excluded.review_count,
    completed_deals = excluded.completed_deals;

  -- 4. Insert Verified Sample Listings (Nigeria Pre-Loved Essentials)
  insert into public.listings (
    id, seller_id, title, description, price_kobo, category, subcategory, condition,
    state, lga, neighborhood, images, status, is_featured
  ) values
  (
    'b1eebc99-9c0b-4ef8-bb6d-6bb9bd380b22',
    demo_user_id,
    'iPhone 15 Pro Max 256GB Natural Titanium (Battery 96%)',
    'Flawless condition, zero scratches. Box, original cable, and Apple receipt included. Tested with clean IMEI and iCloud unlocked. Available for physical inspection and OTP release.',
    165000000,
    'electronics',
    'Phones & Tablets',
    'Like new',
    'Lagos',
    'Ikeja',
    'Ikeja GRA',
    array['https://images.unsplash.com/photo-1695048133142-1a20484d2569?auto=format&fit=crop&w=800&q=80'],
    'active',
    true
  ),
  (
    'c2eebc99-9c0b-4ef8-bb6d-6bb9bd380c33',
    demo_user_id,
    'MacBook Pro 14" M2 Pro 16GB RAM 512GB SSD Space Gray',
    'US Tokunbo, pristine condition. 48 battery cycle count. Used lightly for UI design. Original 67W MagSafe charger included. Physical inspection handshake welcome.',
    185000000,
    'computers',
    'Laptops',
    'Like new',
    'Lagos',
    'Ikeja',
    'Maryland',
    array['https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=800&q=80'],
    'active',
    true
  ),
  (
    'd3eebc99-9c0b-4ef8-bb6d-6bb9bd380d44',
    demo_user_id,
    'PlayStation 5 Disc Edition + 2 DualSense Controllers & 3 Games',
    'Purchased in UK, rarely used. Comes with FIFA 24, Spider-Man 2, and God of War Ragnarök disc. All cables and box available. Inspection in Ikeja.',
    78000000,
    'gaming',
    'Consoles',
    'Like new',
    'Lagos',
    'Ikeja',
    'Allen Avenue',
    array['https://images.unsplash.com/photo-1606813907291-d86efa9b94db?auto=format&fit=crop&w=800&q=80'],
    'active',
    false
  ) on conflict (id) do nothing;

end $$;
