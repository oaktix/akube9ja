-- ============================================================================
-- MIGRATION: Remove all seeded non-admin test data from Supabase
-- Keep: admin profile (role = 'admin')
-- Remove: all seller / buyer / user seeded rows + their auth.users entries
--
-- Run in: Supabase SQL Editor (app.supabase.com → SQL Editor → New Query)
-- ============================================================================

-- Step 1: Collect non-admin seeded profile IDs for reference
-- (These are profiles whose emails match our known seeded test accounts)
-- We will NOT touch any user whose email is not in this known seed list.

DO $$
DECLARE
  v_seller_id  uuid;
  v_buyer_id   uuid;
  v_user_id    uuid;
BEGIN

  -- Resolve IDs from the profiles table by their seeded emails
  SELECT id INTO v_seller_id FROM public.profiles WHERE email IN (
    'seller@akube9ja.com',
    'emeka.okafor@akube9ja.com'
  ) LIMIT 1;

  SELECT id INTO v_buyer_id FROM public.profiles WHERE email IN (
    'buyer@akube9ja.com',
    'tunde.bakare@akube9ja.com'
  ) LIMIT 1;

  SELECT id INTO v_user_id FROM public.profiles WHERE email IN (
    'user@akube9ja.com',
    'amina.yusuf@akube9ja.com'
  ) LIMIT 1;

  -- -------------------------------------------------------------------------
  -- Step 2: Delete dependent rows first (FK cascade may handle some of these,
  -- but we're being explicit for safety)
  -- -------------------------------------------------------------------------

  -- Ledger transactions
  DELETE FROM public.ledger_transactions
    WHERE user_id IN (v_seller_id, v_buyer_id, v_user_id);

  -- Offer messages
  DELETE FROM public.offer_messages
    WHERE EXISTS (
      SELECT 1 FROM public.offers o
      WHERE o.id = offer_messages.offer_id
        AND (o.buyer_id IN (v_seller_id, v_buyer_id, v_user_id)
          OR o.seller_id IN (v_seller_id, v_buyer_id, v_user_id))
    );

  -- Offers (buyer or seller is one of the seeded non-admin users)
  DELETE FROM public.offers
    WHERE buyer_id  IN (v_seller_id, v_buyer_id, v_user_id)
       OR seller_id IN (v_seller_id, v_buyer_id, v_user_id);

  -- Listings
  DELETE FROM public.listings
    WHERE seller_id IN (v_seller_id, v_buyer_id, v_user_id);

  -- Wallets
  DELETE FROM public.wallets
    WHERE user_id IN (v_seller_id, v_buyer_id, v_user_id);

  -- Push subscriptions
  DELETE FROM public.push_subscriptions
    WHERE user_id IN (v_seller_id, v_buyer_id, v_user_id);

  -- Profiles (must come after all FK dependents)
  DELETE FROM public.profiles
    WHERE id IN (v_seller_id, v_buyer_id, v_user_id);

  -- -------------------------------------------------------------------------
  -- Step 3: Remove from auth.users (Supabase Auth)
  -- This permanently deletes their login credentials.
  -- Requires the service role / postgres role.
  -- -------------------------------------------------------------------------

  DELETE FROM auth.users
    WHERE email IN (
      'seller@akube9ja.com',
      'emeka.okafor@akube9ja.com',
      'buyer@akube9ja.com',
      'tunde.bakare@akube9ja.com',
      'user@akube9ja.com',
      'amina.yusuf@akube9ja.com'
    );

  RAISE NOTICE 'Seeded non-admin accounts removed successfully.';
END $$;

-- ============================================================================
-- Verification: Run this SELECT after the script to confirm only admin remains
-- ============================================================================
-- SELECT id, email, role FROM public.profiles ORDER BY role;
-- SELECT email FROM auth.users ORDER BY created_at;

