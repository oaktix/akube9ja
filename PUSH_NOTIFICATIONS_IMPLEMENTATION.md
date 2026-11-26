# Akube9ja — VAPID Push Notification Implementation

**Share this document with your developer to implement and test live push notifications.**

---

## 1. Overview

Push notifications use the **Web Push API** with **VAPID** (Voluntary Application Server Identification). The flow is:

1. **Client subscribes** via PushManager → sends subscription to `/api/push/subscribe`
2. **Server stores** subscription (endpoint + p256dh + auth + user_id + role) in Supabase table `push_subscriptions`
3. **Trigger event** occurs (new offer, offer accepted, item sold, higher bid, etc.)
4. **Server calls** `webpush.sendNotification()` to the browser
5. **Service worker** (`public/sw.js`) receives the push and displays the notification

---

## 2. File Map

| File | Purpose |
|------|---------|
| `src/lib/pushServer.ts` | Server-side push manager: save/get subscriptions, send to single user, broadcast to role/user, VAPID init |
| `src/lib/pushClient.ts` | Client-side: subscribe user to push, VAPID key conversion |
| `src/components/pwa/PushNotificationPrompt.tsx` | UI prompt asking user to enable push notifications |
| `src/app/api/push/subscribe/route.ts` | API: save push subscription to Supabase |
| `src/app/api/push/send/route.ts` | API: trigger a push + optional email to a user/role |
| `src/lib/supabase/data.ts` | `createLiveNotification()` for in-app notifications (table `notifications`) |
| `public/sw.js` | Service worker: receives push events, shows notification, handles click |
| `supabase/migrations/011_create_notifications_table.sql` | In-app notifications table |
| `supabase/migrations/012_add_role_to_push_subscriptions.sql` | Adds `role` column to `push_subscriptions` |

---

## 3. Environment Variables Required

Set these in `.env.local` (or your hosting provider's env variables):

```env
NEXT_PUBLIC_VAPID_PUBLIC_KEY=your_base64_public_key
VAPID_PRIVATE_KEY=your_base64_private_key
VAPID_SUBJECT=mailto:your-email@domain.com
PUSH_NOTIFICATION_SECRET=some_random_secret_string
DELIVRIE_API_KEY=your_delivrie_key
DELIVRIE_FROM_EMAIL=Akube9ja <notifications@mail.akube9ja.com>
```

### How to generate VAPID keys

```bash
npx web-push generate-vapid-keys
```

This outputs a **public key** and **private key**. Paste them into the env vars above.

> **Important:** The code currently has placeholder fallback keys. They will **not** work for real push delivery. You must generate real VAPID keys.

---

## 4. Subscription Flow (Client → Server)

1. `PushNotificationPrompt.tsx` mounts on dashboard pages for authenticated users without a localStorage push flag.
2. User clicks **"Allow Push Alerts"** → `Notification.requestPermission()` → `subscribeUserToPush()` in `pushClient.ts`.
3. `subscribeUserToPush()`:
   - Gets `PushManager` from service worker registration
   - Subscribes with `applicationServerKey` = VAPID public key
   - POSTs `{ subscription, userId, email, role }` to `/api/push/subscribe`
4. `/api/push/subscribe` → `saveSubscription()` in `pushServer.ts` → upserts into Supabase `push_subscriptions` table (on conflict: endpoint).
5. `DashboardLayout.tsx` sets `localStorage.setItem('akube9ja_push_${user.id}', 'dismissed')` after prompt closes.

---

## 5. Sending Flow (Server → Browser)

Any server route can trigger a push via `POST /api/push/send`:

```json
{
  "title": "New Offer",
  "body": "A buyer offered ₦50,000",
  "url": "/dashboard/sell",
  "target": "user",
  "targetUserId": "<uuid>",
  "targetUserEmail": "<email>",
  "sendEmail": true,
  "secret": "<PUSH_NOTIFICATION_SECRET>"
}
```

- `broadcastPushNotification()` in `pushServer.ts` reads all subscriptions from `push_subscriptions`.
- If `target === "user"` and `userId` is provided, filters to that user's subscriptions.
- If `target === "sellers"` or `"buyers"`, filters by the `role` column (migration 012).
- Calls `webpush.sendNotification()` for each subscription.
- If `sendEmail === true` and email is provided, also calls `/api/email/send` (Delivrie).

### Auto-triggers already wired in code

| Event | Notification Channels | Recipient |
|-------|----------------------|-----------|
| New offer placed | Push + Email + In-app | Seller |
| Offer completed (item sold) | Push + Email + In-app | Competing buyers |
| Higher bid detected | Push + Email + In-app | Other buyers with active offers |
| Item back on market | Push | Past buyers |

---

## 6. In-App Notifications (Separate from Push)

Stored in `public.notifications` table (migration 011).

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/notifications?userId=...` | GET | Fetch user's notifications |
| `/api/notifications/[id]` | PATCH | Mark single notification as read |
| `/api/notifications/mark-all-read` | POST | Mark all notifications as read |

`DashboardLayout.tsx` polls every 4 seconds and shows an unread badge + **"Mark all as read"** button.

---

## 7. Database Migrations to Run

Run these in **Supabase Dashboard → SQL Editor** in order:

### Migration 011 — Notifications table
```sql
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null check (type in (
    'offer_made', 'offer_accepted', 'offer_countered', 'offer_rejected', 'offer_cancelled',
    'higher_bid', 'item_sold', 'escrow_funded', 'in_collection', 'transaction_completed', 'system_message'
  )),
  title text not null,
  body text not null,
  data jsonb default '{}'::jsonb,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user_id on public.notifications(user_id);
create index if not exists idx_notifications_user_read on public.notifications(user_id, read);
create index if not exists idx_notifications_created_at on public.notifications(created_at desc);

alter table public.notifications enable row level security;

create policy "Users can view their own notifications"
  on public.notifications for select
  using (auth.uid() = user_id);

create policy "Users can update their own notifications"
  on public.notifications for update
  using (auth.uid() = user_id);

create policy "Service role can insert notifications"
  on public.notifications for insert
  with check (true);
```

### Migration 012 — Role column on push_subscriptions
```sql
alter table public.push_subscriptions add column if not exists role text;
create index if not exists idx_push_subscriptions_role on public.push_subscriptions(role);
```

---

## 8. Current Status / Known Gaps

| Item | Status |
|------|--------|
| VAPID keys | Placeholder fallbacks only — **must be replaced with real keys** |
| Migration 011 (`notifications` table) | Written but **must be run in Supabase SQL Editor** |
| Migration 012 (`role` column on `push_subscriptions`) | Written but **must be run in Supabase SQL Editor** |
| iOS Safari push | Only works on iOS 16.4+ and only when site is added to home screen as PWA |
| Push subscription persistence | Saved to Supabase — no in-memory/mock fallbacks |
| Email notifications | Uses Delivrie; falls back to mock mode if `DELIVRIE_API_KEY` not set |

---

## 9. Testing Checklist

1. Run migration `011_create_notifications_table.sql` in Supabase SQL Editor.
2. Run migration `012_add_role_to_push_subscriptions.sql` in Supabase SQL Editor.
3. Set real `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` in `.env.local`.
4. Run `npm run build` — confirm no TypeScript errors (`npx tsc --noEmit`).
5. Open app, sign in, allow push notifications when prompted.
6. Verify a row appears in Supabase `push_subscriptions` table with your `user_id` and `role`.
7. Trigger an offer from another account and confirm push + email + in-app notification arrive.
8. Check `public.notifications` table for in-app records.
9. Test "Mark all as read" button in the notification bell dropdown.

---

## 10. What the Developer Needs From You

- Access to your Supabase project (to run migrations and view tables)
- Your domain/email for `VAPID_SUBJECT`
- Whether you want email notifications via Delivrie (requires `DELIVRIE_API_KEY`)

---

**End of document.** Copy this into a `.md` file and share with your developer.
