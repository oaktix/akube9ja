# Akube9ja: Dashboard Redesign, RLS Authentication & Onboarding Plan

## Executive Summary
This document outlines the strategic product, UX, and architectural overhaul for **Akube9ja** to:
1. **Adopt the Figma Admin Dashboard UI Kit outline** across both the **Admin Command Center** and **User/Seller Portal**, preserving our signature Nigerian Forest Emerald (`#0A5C36`) and Warm Terracotta (`#E8590C`) palette.
2. **Standardize platform terminology**: Formally deprecate "unwanted" in favor of **"pre-loved"** and **"pre-owned"** across all user copy and marketing.
3. **Implement RLS (Row-Level Security) & Route Protection**: Gate user-specific and administrative routes with `/login` and `/signup`, supported by an active session state and RBAC permissions.
4. **Deploy a Product-Managed Onboarding Flow (`/onboarding`)**: Design a progressive, high-trust 4-step onboarding journey with Zeeh Africa NIN verification, safe hub preferences, and personalized first-action routing.

---

## 1. Product Management Framework (Jobs-to-be-Done & Journey Alignment)

### 1.1 Core Problem Statement & JTBD
* **Sellers:** *"When I have quality gadgets or designer items I no longer use, I want a secure platform where only verified buyers make realistic offers, so that I can sell without fake bank alerts or security fears."*
* **Buyers:** *"When I am looking for premium devices or furniture, I want transparent condition reports and escrow protection, so that I only pay when I physically inspect and approve the item."*
* **Admins:** *"When managing high transaction volumes, I need a single-pane-of-glass dashboard displaying real-time escrow balances, dispute resolution workflows, and identity compliance status."*

### 1.2 Terminology Standardization
* **Prohibited term:** `unwanted`
* **Approved terms:** `pre-loved`, `pre-owned`, `gently used`
* **Updated Brand Slogan:**  
  *"Give your pre-loved items a new home. Buy and sell with confidence."*
* **Catalog Header:**  
  *"Discover verified pre-owned phones, laptops, and home goods across Nigeria."*

---

## 2. Dashboard Layout Overhaul (Figma UI Kit Outline)

The Free Admin Dashboard UI Kit (`4hY7ayfYQDW6uY4ThkJkCD`) features a high-density, 3-column layout structure:

```
+-----------------------------------------------------------------------------------------------+
| TOP BAR: Breadcrumbs | Global Search | Escrow Notifications (3) | User Profile Chip           |
+------------+-------------------------------------------------------------+--------------------+
| SIDEBAR    | MAIN ANALYTICS & OPERATIONS CANVAS                          | RIGHT INSIGHT RAIL |
|            |                                                             |                    |
| • Overview | [1. Live Activity Ticker & Real-Time Status]                | [Monthly Escrow    |
| • Catalog  |                                                             |  Payout Card]      |
| • Escrow   | [2. Dual-Axis Escrow & Transaction Volume Graph (30-Day)]   | • ₦1,485,000 Net   |
| • Disputes |                                                             | • BVN Payout CTA   |
| • Identity | [3. 4-Card Quick Metrics Grid: GMV | Escrow | Users | Fees] |                    |
| • Ledger   |                                                             | [Top Pre-Loved     |
| • Settings | [4. Data Table: Escrow Transactions / Dispute Desk]         |  Categories Bento] |
|            |    - Columns: ID | Item | Buyer/Seller | ₦ | OTP Status   |                    |
| [Role]     |                                                             | [Daily Trade       |
| [Switch]   |                                                             |  Volume Bars]      |
+------------+-------------------------------------------------------------+--------------------+
```

### 2.1 Admin Command Center (`/admin`)
* **Sidebar:** Overview, Escrow Transactions, Zeeh NIN/BVN Queue, Double-Entry Ledger, Disputes & Refunds, 3-Strike Seller Violations, Platform Settings.
* **Main Canvas:**
  - Real-time active users & platform escrow volume graph.
  - 4 KPI cards: Total Transacted GMV, Current Locked Escrow, 10% Platform Revenue, Verified NIN Count.
  - Live Transaction & Compliance Management Data Table with status pills and 1-click approvals.
* **Right Rail:**
  - Platform Settlement Reserve widget.
  - Category Volume Distribution (Electronics 45%, Tech 30%, Fashion 15%, Home 10%).
  - Dispute resolution SLA meter (Average resolution time: 4.2 hours).

### 2.2 User & Seller Dashboard (`/profile` & `/dashboard`)
* **Sidebar:** Overview, My Listings, Active Offers Received, Escrow Collections, BVN Wallet & Payouts, Account Security.
* **Main Canvas:**
  - Earnings & Sales Velocity Graph.
  - 4 Personal Metrics: Available Wallet Balance, Funds Locked in Escrow, Active Listings, Completed Sales.
  - Active Orders & Handover Table with direct link to the **Collection & OTP Terminal**.
* **Right Rail:**
  - Quick Payout to Nigerian Bank Card (GTB, Zenith, Kuda).
  - Seller Integrity Score (0 strikes, 4.9⭐ rating).
  - Quick Listing Creator CTA.

---

## 3. Authentication & Row-Level Security (RLS) Gate

### 3.1 Authentication Routes
1. **`/login`**:
   - Clean, high-converting desktop split layout (inspired by Figma `Login+Signup` `107:8197`).
   - Email/Password login + simulated Google / Social auth.
   - Redirect memory (e.g. attempting to checkout redirects to `/login?redirect=/checkout`).
2. **`/signup`**:
   - Initial registration form (Full Name, Email, Phone, Password).
   - Terms & Zeeh Africa verification consent checkbox.
   - Instant transition to the Onboarding Flow.

### 3.2 Role-Based Access Control (RBAC) & State
We will implement an `AuthContext` provider that simulates a real Supabase Auth session with fast development role switching:
* **`GUEST`**: Can browse marketplace, search, view listings and reviews. Cannot make offers, checkout, or access dashboards.
* **`USER` (Buyer/Seller)**: Access to `/profile`, `/checkout`, `/collection`. Access to `/admin` is blocked with an unauthorized error.
* **`ADMIN`**: Full access to `/admin` and all administrative actions.

---

## 4. Product-Managed Onboarding Flow (`/onboarding`)

Based on PM customer journey mapping, the onboarding flow is structured into a 4-step wizard:

```mermaid
flowchart LR
    S1["1. Intent Selection\n(Buy, Sell, or Both)"] --> S2["2. Zeeh Africa NIN\nVerification"]
    S2 --> S3["3. Safe Hub Location\n(State & LGA Selection)"]
    S3 --> S4["4. First Value Moment\n(Browse Pre-Loved or List Item)"]
```

1. **Step 1: Role Intent Selection**:
   - User chooses primary intent: *"I want to buy pre-owned items"*, *"I want to sell pre-loved goods"*, or *"Both"*. Customizes dashboard shortcuts.
2. **Step 2: Zeeh Africa Mandatory NIN Verification**:
   - Transparent trust copy: *"Why we verify: Akube9ja never allows anonymous sellers. Your NIN is encrypted and never revealed publicly."*
   - 11-digit NIN input with real-time formatting.
   - Interactive verification simulator that rewards the user with the green **"NIN Verified"** badge upon completion.
3. **Step 3: Preferred Safe Hubs & Location**:
   - State selector (Lagos, Abuja, Rivers, Oyo, Kano, etc.).
   - Selection of verified public handover locations (e.g., Ikeja City Mall, Lekki Admiralty Hub, Wuse 2 Center).
4. **Step 4: Welcome & First Action**:
   - Displays newly minted verified profile card.
   - Action buttons: *"Explore Pre-Loved Marketplace"* or *"List My First Pre-Loved Item"*.

---

## 5. Technical Implementation Steps

1. **Terminology Sweep:** Replace all instances of `"unwanted"` with `"pre-loved"` or `"pre-owned"` across `src/app/page.tsx`, `src/components/ui/Footer.tsx`, and metadata.
2. **Authentication Infrastructure:**
   - Create `src/context/AuthContext.tsx` with user state, login/logout, and role switcher.
   - Build `src/app/login/page.tsx` & `src/app/signup/page.tsx` inspired by Figma UI Kit auth screens.
   - Add route protection guards for `/admin`, `/checkout`, `/collection`, and `/profile`.
3. **Onboarding Flow:**
   - Build `src/app/onboarding/page.tsx` with the 4-stage progressive wizard.
4. **Figma Dashboard Layout Component:**
   - Create `src/components/dashboard/DashboardLayout.tsx` implementing the 3-column Figma outline (Collapsible Sidebar, Top Bar with notifications/search, Main Area, and Right Insight Rail).
   - Rebuild `src/app/admin/page.tsx` using this layout with administrative widgets.
   - Rebuild `src/app/profile/page.tsx` (and add `/dashboard`) using this layout with user/seller metrics.
5. **Testing & Verification:** Run `npm run build` to guarantee type safety and zero compilation regressions.

---

## 6. Feedback & Approval Request

Please review this plan. Upon your approval, I will proceed to execute the implementation step-by-step.

