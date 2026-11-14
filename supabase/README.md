# Akube9ja Supabase Migration Guide

This guide walks you step-by-step through setting up your Supabase project, executing the database schema, configuring Row Level Security (RLS), and hooking up authentication and storage.

---

## 1. Get Your Supabase Credentials (Modern Keys Only)

> [!IMPORTANT]
> **No Legacy Keys**: Supabase is retiring legacy JWT keys (`anon` / `service_role`). Akube9ja strictly uses the modern **Publishable** (`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`) and **Secret** (`SUPABASE_SECRET_KEY`) API keys. Do **NOT** use database connection strings or JWT secrets in `.env.local`.

1. Go to **[https://app.supabase.com](https://app.supabase.com)** and create or select your project.
2. In the left sidebar, navigate to **Project Settings** (gear icon) -> **API Keys**:
   - **Project URL**: Copy the URL (e.g., `https://scyxydobconzodhcgfkx.supabase.co`) -> Paste into `NEXT_PUBLIC_SUPABASE_URL` in `.env.local`
   - **Publishable Key** (starts with `sb_pub_` or modern standard): Copy key -> Paste into `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in `.env.local`
   - **Secret Key** (starts with `sb_sec_`): Copy key -> Paste into `SUPABASE_SECRET_KEY` in `.env.local`

---

## 2. Execute SQL Schema in Supabase

1. In your Supabase dashboard, click **SQL Editor** (icon `>_` on the left sidebar).
2. Click **+ New query**.
3. Open [`supabase/schema.sql`](file:///c:/Users/Baale%20Cruise/Documents/Akube9ja/supabase/schema.sql) in this repository, copy its full contents, and paste them into the query editor.
4. Click **Run** (or press `Ctrl+Enter` / `Cmd+Enter`).

### What `schema.sql` sets up:
- **Enums & Types**: `user_role`, `item_condition`, `listing_status`, `offer_status`, `chat_message_type`.
- **Tables**:
  - `profiles`: Synced with `auth.users`, stores public profile information, ratings, and private address details.
  - `listings`: Pre-loved marketplace items, conditions, images, and prices in Kobo.
  - `offers`: Outgoing and incoming offers, OTP handshake codes, and dedicated settlement details.
  - `offer_messages`: Audit trail and chat messages between buyer and seller.
  - `wallets`: User balances (available and locked in settlement).
  - `ledger_transactions`: Double-entry accounting transactions.
  - `push_subscriptions`: Web push endpoints and VAPID keys.
- **Row Level Security (RLS)**:
  - Sellers and buyers can only see and modify their own offers and messages.
  - Private address (`house_number`) and raw NIN are kept confidential.
  - Active listings are publicly queryable.
- **Automated Auth Trigger (`on_auth_user_created`)**:
  - Automatically provisions a `profiles` and a `wallets` row whenever a user signs up via Supabase Auth.
- **Storage Buckets**:
  - `listing-images` (public read, authenticated write)
  - `avatars` (public read, user write)

---

## 3. (Optional) Run Seed Data

If you want initial sample verified listings in Lagos:
1. In **SQL Editor**, click **+ New query**.
2. Open [`supabase/seed.sql`](file:///c:/Users/Baale%20Cruise/Documents/Akube9ja/supabase/seed.sql), copy and paste into the editor, then click **Run**.

---

## 4. Codebase Integration

The project includes pre-configured client utilities in `src/lib/supabase/`:
- **Browser Client**: [`src/lib/supabase/client.ts`](file:///c:/Users/Baale%20Cruise/Documents/Akube9ja/src/lib/supabase/client.ts) (for client components)
- **Server Client**: [`src/lib/supabase/server.ts`](file:///c:/Users/Baale%20Cruise/Documents/Akube9ja/src/lib/supabase/server.ts) (for Server Components, Server Actions, and Route Handlers)
- **Admin Client**: [`src/lib/supabase/admin.ts`](file:///c:/Users/Baale%20Cruise/Documents/Akube9ja/src/lib/supabase/admin.ts) (for privileged admin operations using the Secret Key)

