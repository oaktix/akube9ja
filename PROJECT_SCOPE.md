# Akube9ja — Project Scope & Design Rationale

**Share this document with your developer so they understand the business context and why the system is architected this way.**

---

## 1. What Akube9ja Is

Akube9ja is a peer-to-peer (P2P) marketplace for buying and selling **fairly used / pre-loved items** (phones, laptops, home goods, fashion) across Nigeria.

The core differentiator is **protected escrow settlement** with **physical inspection**:

- Buyer pays into escrow (funds locked, not released to seller)
- Buyer meets seller in person, inspects and tests the item
- Buyer shares a 6-digit OTP with seller only when 100% satisfied
- Seller inputs the OTP → instant bank payout to seller (minus 10% platform commission)

If the buyer rejects the item, escrow funds are returned.

---

## 2. Core Business Rules

| Rule | Implementation |
|------|---------------|
| **One active offer per buyer per listing** | A buyer cannot have more than one pending/countered/accepted/in_collection/escrow_funded offer on the same listing. Duplicate attempts return a `DUPLICATE_OFFER` error. |
| **Completed offer = listing sold** | When any offer reaches `completed` status, the listing is forced to `sold`, all competing offers are cancelled, and competing buyers are notified (in-app + push + email). |
| **No negotiation after completion** | Offers in terminal states (`completed`, `rejected`, `cancelled`, `expired`, `withdrawn`) cannot be updated via PATCH. |
| **Sellers only see their own listings** | The sell dashboard queries listings filtered by `seller_id = current_user_id` at the database level. |
| **Sold items removed from public view** | `getLiveListings()` filters out `sold`, `removed`, `rejected`, `deleted`, `draft` listings from homepage and marketplace. |

---

## 3. Key Entities & Lifecycles

### Listing Status Flow
```
draft → pending_review → active → reserved → sold
                              ↘ removed / rejected
```

- `active`: live and available for offers
- `reserved`: an offer has been accepted, item held for buyer
- `sold`: transaction completed, item off market
- `removed`: deleted by seller or admin
- `rejected`: rejected by admin

### Offer Status Flow
```
pending → countered → accepted → escrow_funded → in_collection → completed
     ↘ rejected   ↘ withdrawn   ↘ expired   ↘ cancelled
```

- `pending`: submitted, awaiting seller response
- `countered`: seller made a counter-offer
- `accepted`: agreed, buyer notified to fund escrow
- `escrow_funded`: buyer locked payment in escrow
- `in_collection`: physical handover phase, OTP issued
- `completed`: OTP verified, payout released to seller

### Transaction Status (derived from Offer)
`OFFER_ACCEPTED` → `AWAITING_PAYMENT` → `PAYMENT_CONFIRMED` → `AWAITING_COLLECTION` → `COLLECTED` → `SETTLEMENT_PENDING` → `COMPLETED`

---

## 4. Database Tables (Supabase)

| Table | Purpose |
|-------|---------|
| `profiles` | User accounts (id, full_name, email, role, phone, NIN/BVN verification flags, wallet info) |
| `listings` | Items for sale (title, price, condition, location, images, seller_id, status) |
| `offers` | Buyer offers on listings (listing_id, buyer_id, seller_id, amount, status, otp_code) |
| `offer_messages` | Audit trail / chat messages per offer |
| `wallets` | User wallet balances (available, escrow_locked, lifetime_settled) |
| `ledger_transactions` | Double-entry ledger for payouts and commissions |
| `notifications` | In-app notifications (type, title, body, read flag, created_at) |
| `push_subscriptions` | Web Push subscriptions (endpoint, p256dh, auth, user_id, role) |
| `disputes` | Dispute records for problematic transactions |

---

## 5. Architecture Decisions & Rationale

### 5.1 Server-Side API Routes Instead of Direct Client DB Writes
All mutations (create offer, update offer status, create listing, update listing, delete listing) go through Next.js API routes (`/api/offers`, `/api/listings`, etc.) that use the **Supabase Admin Client** (`SUPABASE_SECRET_KEY`).

**Why:** The Admin Client bypasses Row Level Security (RLS), ensuring server-side validation of ownership and business rules cannot be bypassed by a malicious client. The browser never holds the service role key.

### 5.2 `getLiveListings()` Has Two Code Paths
1. **Browser:** Fetches from `/api/listings` server route (bypasses RLS restrictions)
2. **Server / fallback:** Direct Supabase query via `createClient()` (anon key, subject to RLS)

**Why:** The app runs both in the browser (client components) and potentially on the server. The API route acts as a trusted intermediary.

### 5.3 Client-Side Polling (4s Interval)
`DashboardLayout.tsx` and `sell/page.tsx` poll for new data every 4 seconds. Real-time Supabase Realtime channels are also used where available, with polling as fallback.

**Why:** Ensures live updates (new offers, status changes) appear without requiring a page reload, even if Realtime connections drop.

### 5.4 Notifications Are a Separate Table (`notifications`)
In-app notifications are **not** derived from the `offers` table anymore. They have their own table with `type`, `title`, `body`, `read`, and `data` columns.

**Why:** Previously the notification bell just showed `Offer[]` objects, which conflated transaction state with alerts. A dedicated table supports distinct notification types (`higher_bid`, `item_sold`, `system_message`, etc.) and read/unread tracking.

### 5.5 Push Notifications Use VAPID + `push_subscriptions` Table
Subscriptions are persisted in Supabase, not in memory. Role-based filtering (`sellers` vs `buyers`) uses a `role` column on the subscription row.

**Why:** Survives server restarts and deployments. Enables targeted notifications (e.g., "notify only sellers about platform updates").

---

## 6. Problems This Implementation Solves

| Problem | Root Cause | Fix |
|---------|-----------|-----|
| Sold items still showing on homepage/marketplace | `getLiveListings()` didn't filter `sold` status; Supabase query had no status filter | Added `isListingAvailable()` filter on both API and direct DB paths |
| Completed offers still renegotiable | PATCH /api/offers had no terminal-state guard | Block updates to `completed`, `rejected`, `cancelled`, `expired`, `withdrawn` |
| Multiple offers from same buyer on one listing | No duplicate-offer check at creation | `POST /api/offers` rejects if buyer already has an active offer on the listing |
| Competing buyers not notified when item sold | Only a push was sent; no email or in-app record | `PATCH /api/offers` now sends in-app + push + email to all competing buyers |
| No push notifications arriving | VAPID placeholders, no `role` column, no real keys | Added `role` column migration; `broadcastPushNotification` filters by role; requires real VAPID keys |
| Other user's listings appearing in seller dashboard | `getLiveListings()` fetched all listings; relied on client-side filter only | Added `sellerId` parameter with server-side `.eq("seller_id", ...)` filter |
| "NaN" showing as offer amount | `formatNaira(NaN)` returns "NaN"; amounts could be undefined | `formatNaira()` returns `₦0` for invalid input; all amount computations default to `0` |

---

## 7. Notification Channels

When a trigger event fires, notifications are sent through up to three channels:

1. **In-app** — Written to `notifications` table; visible in the dashboard bell dropdown; "Mark all as read" support.
2. **Push** — Web Push via VAPID to the user's browser/service worker; requires subscription and real VAPID keys.
3. **Email** — Via Delivrie transactional email; falls back to mock/console logging if `DELIVRIE_API_KEY` is not configured.

---

## 8. Tech Stack Summary

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 15 (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS |
| Backend / DB | Supabase (PostgreSQL + Realtime) |
| Auth | NextAuth.js (beta) |
| Payments / Escrow | Wallet-based escrow (kobo amounts), 10% platform commission |
| Push | Web Push API + `web-push` library + VAPID |
| Email | Delivrie API |
| Images | Cloudinary (upload + compression) |
| Icons | Phosphor Icons |
| Animations | GSAP, Lenis |

---

## 9. What a New Developer Should Know

- **Never commit secrets.** `.env.local` contains `SUPABASE_SECRET_KEY`, `VAPID_PRIVATE_KEY`, `DELIVRIE_API_KEY`. These are server-side only.
- **Amounts are stored in kobo** (100 kobo = ₦1). All display logic divides by 100.
- **The admin client bypasses RLS.** Use it only in API routes, never expose it to the browser.
- **Run migrations before testing.** Migrations `011` and `012` must be applied to Supabase for notifications and role-aware push to work.
- **iOS push is limited.** Web Push on iOS requires iOS 16.4+ and the site added to the home screen as a PWA.

---

**End of document.** This should give your developer sufficient context to maintain and extend the system without introducing regressions to the core business rules.
