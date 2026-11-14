# AKUBE9JA
## Technical Product Requirements Document (Technical PRD)
**Version:** 1.0  
**Product:** Nigeria-wide peer-to-peer second-hand marketplace  
**Build approach:** AI-assisted development  
**Primary stack:** Next.js, React, Supabase, Vercel, Cloudinary  
**External integrations:** Zeeh Africa Identity Verification, Bachs Virtual Accounts and Payments

---

# 1. Product objective

Build Akube9ja as a secure, responsive, Nigeria-wide online marketplace where individuals and businesses can list, discover, buy and sell second-hand or surplus goods.

The platform must prioritise trust, verified identities, transparent transactions, protected payments, authenticated collection and accountable seller behaviour.

**Brand promise:**  
"Give your unwanted items a new home. Buy and sell with confidence."

## 1.1 Core product principles

1. One account can buy and sell.
2. Users can browse without registering.
3. NIN verification is compulsory before buying or listing.
4. BVN verification is compulsory before withdrawing seller proceeds.
5. Payments must be traceable and reconciled.
6. A seller must not be able to confirm collection on behalf of a buyer.
7. Buyer collection must be authenticated using a transaction-specific OTP.
8. No unrestricted buyer-seller chat in the initial release.
9. All important financial and administrative activities must be auditable.
10. The system must be designed to prevent fraudulent listings, duplicate payments and unauthorised fund releases.

# 2. Technology architecture

## 2.1 Approved technology stack

| Layer | Technology | Responsibility |
|---|---|---|
| Frontend | Next.js + React + TypeScript | Web application and user interface |
| UI styling | Tailwind CSS + shadcn/ui | Responsive interface and reusable components |
| Backend | Next.js Route Handlers / server-side services | Business logic and integrations |
| Database | Supabase PostgreSQL | Persistent application data |
| Authentication | Supabase Auth | User registration, login and sessions |
| Authorisation | Supabase RLS + server-side checks | Access control |
| File storage | Cloudinary | Listing images and image transformations |
| Hosting | Vercel | Application deployment |
| Identity verification | Zeeh Africa | NIN and BVN verification |
| Payment / virtual accounts | Bachs | Virtual accounts, payment collection and supported payouts |
| Notifications | Email provider + SMS provider | OTPs, alerts and transactional notifications |
| Monitoring | Sentry + Vercel logs | Error reporting and performance monitoring |
| Product analytics | PostHog | Funnel, user and transaction analytics |

Use the latest stable, mutually compatible package versions at project initiation. Pin versions in the lockfile and avoid unnecessary dependencies.

## 2.2 Architecture rules

- Use Next.js App Router.
- Use TypeScript in strict mode.
- Use a modular monolith architecture for the first release.
- Keep business logic separate from UI components.
- All privileged operations must execute on the server.
- Use Supabase migrations for every database change.
- Use Supabase RLS as a second layer of data protection.
- Never expose service-role keys, payment secrets or identity-provider secrets in the browser.
- Do not allow the frontend to write directly to financial ledger tables.
- Use database transactions for every multi-step financial operation.
- Use idempotency keys for payment creation, webhook processing, OTP confirmation and payouts.

## 2.3 High-level architecture

```text
USER
 |
 | Next.js / React
 |
 V
VERCEL APPLICATION
 |
 +-- Authentication service
 |
 +-- Marketplace service
 |
 +-- Listing and image service
 |
 +-- Offer and negotiation service
 |
 +-- Transaction service
 |
 +-- Wallet and ledger service
 |
 +-- Collection / OTP service
 |
 +-- Verification service
 |
 +-- Notification service
 |
 +-- Admin service
 |
 V
SUPABASE POSTGRESQL
 |
 +-- Users and profiles
 +-- Identity verification records
 +-- Listings and images
 +-- Offers and transactions
 +-- Wallets and ledger entries
 +-- Collection appointments
 +-- OTP records
 +-- Refunds and disputes
 +-- Reviews and violations
 +-- Audit logs
 |
 +-----------------------+
 |                       |
 V                       V
ZEEH AFRICA             BACHS
NIN / BVN               Virtual accounts
Verification            Collections / payouts
 |
 V
CLOUDINARY
Listing image storage
```

# 3. User roles and permissions

The system must support the following roles:

### 3.1 Guest
- Browse listings.
- Search and filter products.
- View public seller profiles.
- View public ratings.
- View listing details.
- Cannot make offers, purchase or list items.

### 3.2 Registered user
- Manage profile.
- Complete NIN verification.
- Save favourite listings.
- Make offers.
- Buy items.
- List items for sale.
- Manage listings.
- View transaction history.
- Access wallet information.

### 3.3 Verified seller
- Publish listings.
- Accept or reject offers.
- Counteroffer.
- Arrange collection.
- Receive sale proceeds after an authenticated collection.
- Withdraw eligible funds after BVN verification.

### 3.4 Administrator
- Manage users.
- Manage listings.
- Manage categories.
- Review reported listings.
- Manage disputes.
- Review identity-verification status.
- Monitor payments and ledger entries.
- Manage commission rates.
- Suspend accounts.
- Review appeals.
- View financial reports.
- Access audit records.

### 3.5 Super administrator
All administrator permissions, plus:
- Create and manage admin accounts.
- Assign permissions.
- Configure platform-wide settings.
- Manage financial and compliance configuration.
- Approve exceptional financial operations.

Use role-based access control (RBAC). Never rely only on frontend role checks.

# 4. User registration and identity verification

## 4.1 Registration

Users must be able to register with:
- Full name.
- Email address.
- Mobile number.
- Password or supported passwordless authentication.
- Acceptance of terms and privacy policy.

Supabase Auth handles account authentication.

After registration, the user must complete NIN verification before they can buy or sell.

## 4.2 NIN verification through Zeeh Africa

Create a dedicated identity verification service.

Required workflow:

1. User selects NIN verification.
2. Display consent notice and privacy explanation.
3. User provides NIN and any additional fields required by Zeeh.
4. User explicitly consents to verification.
5. Frontend sends the request to the application backend.
6. Backend communicates with Zeeh using secret credentials.
7. Backend records the provider reference and verification outcome.
8. The user receives a success, pending, review or failure message.
9. A verified user receives a public identity-verified badge.

Possible internal statuses:

- `not_started`
- `pending`
- `verified`
- `review_required`
- `failed`
- `expired`

Do not assume an inconclusive or review-required response means verification failed.

### Security requirements

- NIN must never appear on a public profile.
- Do not expose raw identity-provider responses to the browser.
- Encrypt sensitive identity data at rest where retention is necessary.
- Restrict identity records to authorised backend services and designated administrators.
- Record consent timestamp, consent version and provider reference.
- Store only the minimum information needed for verification and legal obligations.
- Do not log full NIN or BVN values.
- Provide a mechanism for users to request correction of inaccurate personal information.

The Zeeh integration must use an adapter:

```typescript
interface IdentityProvider {
  verifyNIN(input: NINVerificationInput): Promise<VerificationResult>;
  verifyBVN(input: BVNVerificationInput): Promise<VerificationResult>;
  getVerificationStatus(reference: string): Promise<VerificationResult>;
}
```

Implement the Zeeh adapter only after receiving its current API documentation, sandbox credentials and webhook specifications.

## 4.3 BVN verification

BVN verification is required before withdrawals.

Workflow:

1. User opens wallet withdrawal settings.
2. User supplies BVN and completes required consent.
3. Backend submits verification to Zeeh.
4. Backend checks the returned identity details against the user's registered identity.
5. Successful verification enables withdrawal eligibility.
6. Failed or mismatched results are routed to review.

The public profile must never display the BVN number or disclose whether BVN verification has been completed.

Public profile badges are limited to:
- Identity verified.
- Membership date.
- Number of completed transactions.
- Seller rating.

# 5. Marketplace listings

## 5.1 Listing creation

A verified user can create a listing.

Required fields:

- Listing title.
- Description.
- Category.
- Subcategory.
- Condition.
- Asking price.
- Location.
- State.
- Local government area.
- Collection area or neighbourhood.
- Minimum acceptable price (private to seller).
- Up to a configurable number of images.
- Availability status.

Condition options:

- Brand new.
- Like new.
- Good.
- Fair.
- For parts / repair.

Listing statuses:

- `draft`
- `pending_review`
- `active`
- `reserved`
- `sold`
- `rejected`
- `removed`
- `expired`

## 5.2 Listing images

Use Cloudinary for listing image uploads.

Requirements:
- Upload from mobile and desktop.
- Multiple images per listing.
- Image preview before submission.
- Image compression and optimisation.
- Responsive image delivery.
- Image deletion and replacement.
- Configurable maximum image count.
- Server-generated upload signatures.
- Validate file type, file size and upload ownership.
- Do not permit executable files or arbitrary document uploads as listing images.

The browser must never receive Cloudinary API secrets.

Store Cloudinary asset IDs, secure URLs, dimensions, order and ownership metadata in Supabase.

## 5.3 Marketplace discovery

Implement:

- Keyword search.
- Category filters.
- Price range.
- Product condition.
- State and location.
- Newest listings.
- Lowest price.
- Highest price.
- Seller rating.
- Verified sellers.
- Recently viewed items.
- Saved listings.

Search should be indexed and paginated. Use PostgreSQL full-text search initially. Design the search layer so a dedicated search service can be added later without rewriting the marketplace.

## 5.4 Prohibited items

Administrators must be able to maintain a prohibited-items policy and category restrictions.

Listings must be reportable. The system must support automated keyword flags and manual review, without relying on keyword detection as the only enforcement method.

# 6. Offers and negotiation

There must be no unrestricted in-app chat in the initial release.

All negotiation takes place through structured offers.

## 6.1 Offer workflow

1. Buyer opens a listing.
2. Buyer submits an offer.
3. Seller receives a notification.
4. Seller can accept, reject or counteroffer.
5. Buyer can accept, reject or submit another offer.
6. An accepted offer creates a transaction.
7. The listing is reserved according to the configured reservation rules.

Offer statuses:

- `pending`
- `accepted`
- `rejected`
- `countered`
- `withdrawn`
- `expired`

Offer history must be preserved.

## 6.2 Offer restrictions

- A buyer cannot offer on their own listing.
- An offer must be greater than zero.
- The seller's private minimum price must never be returned to the buyer.
- A buyer cannot pay against an expired or rejected offer.
- Only the buyer or seller involved can act on their offer.
- Offer acceptance must be atomic to prevent two buyers reserving the same listing.

# 7. Transaction and payment architecture

This is the most critical module of Akube9ja.

## 7.1 Commercial model

Akube9ja charges the seller a 10% commission.

Example:

| Item | Amount |
|---|---:|
| Accepted sale price | ₦250,000 |
| Platform commission (10%) | ₦25,000 |
| Seller entitlement | ₦225,000 |

The commission rate must be configurable by an authorised administrator.

Payment processing charges must be accounted for within the agreed commission allocation. Do not silently add a second buyer or seller fee.

The platform must calculate and disclose all charges before the buyer confirms payment.

## 7.2 Transaction lifecycle

Use the following states:

```text
OFFER_ACCEPTED
      |
      V
AWAITING_PAYMENT
      |
      V
PAYMENT_PROCESSING
      |
      V
PAYMENT_CONFIRMED
      |
      V
AWAITING_COLLECTION
      |
      V
COLLECTION_SCHEDULED
      |
      V
COLLECTION_AUTHENTICATION
      |
      V
COLLECTED
      |
      V
SETTLEMENT_PENDING
      |
      V
COMPLETED
```

Additional exceptional states:

- `PAYMENT_FAILED`
- `CANCELLED`
- `REFUND_PENDING`
- `REFUNDED`
- `DISPUTED`
- `EXPIRED`
- `MANUAL_REVIEW`

Every state transition must be validated by the backend.

## 7.3 Payment-provider abstraction

Create a provider-independent payment interface.

```typescript
interface PaymentProvider {
  createPayment(input: CreatePaymentInput): Promise<PaymentResult>;
  verifyPayment(reference: string): Promise<PaymentResult>;
  createVirtualAccount(input: VirtualAccountInput): Promise<VirtualAccountResult>;
  createPayout(input: PayoutInput): Promise<PayoutResult>;
  verifyWebhook(request: Request): Promise<WebhookVerificationResult>;
}
```

Bachs must be implemented as one provider adapter.

Do not make the marketplace transaction service depend directly on Bachs-specific response formats.

## 7.4 Bachs integration

The Bachs integration must support the capabilities enabled on the Akube9ja business account.

Potential functions:

- Create or retrieve an NGN virtual account.
- Receive and process deposit events.
- Retrieve payment information.
- Create and track supported payouts.
- Manage connected accounts if approved for the marketplace model.
- Reconcile provider transactions against the internal ledger.

Important distinction:

**A permanent virtual account is not automatically an order-specific payment reference.**

If the same account receives many transfers, the backend must match the incoming deposit to the correct user and transaction using verified provider data and explicit matching rules. Unmatched deposits must go into a manual review queue.

For a specific order, prefer a payment method that returns a unique payment or checkout reference, if supported and approved by Bachs.

### Bachs webhook requirements

The webhook endpoint must:

- Verify the provider's signature using the raw request body.
- Reject invalid signatures.
- Record the provider event ID.
- Deduplicate repeated events.
- Process only confirmed events.
- Validate currency and amount.
- Validate the expected transaction reference.
- Handle delayed and out-of-order events.
- Record provider fees.
- Reconcile provider settlement amounts.
- Return a successful response only after safely recording the event.

Never trust a frontend payment-success redirect as proof of payment.

## 7.5 Protected settlement / escrow

The marketplace must not release seller proceeds until the buyer has authenticated collection.

However, the legal and technical fund-holding mechanism must be confirmed with Bachs and the appropriate regulated financial partner before production.

The development team must not assume:
- That a normal Bachs balance is a regulated escrow account.
- That a virtual account deposit can be reversed through the API.
- That every deposit can be refunded automatically.
- That funds can be held indefinitely.
- That an ordinary merchant account can be used to safeguard customer funds without approval.

Build an independent settlement service with a provider adapter so the final approved safeguarding arrangement can be integrated without rewriting the marketplace.

## 7.6 Internal double-entry ledger

Implement an immutable financial ledger.

Every financial movement must create balanced debit and credit entries.

Ledger accounts should include:

- Buyer funds received.
- Funds held for transactions.
- Seller payable.
- Platform commission revenue.
- Payment processing expense.
- Refund liability.
- Withdrawal payable.
- Provider settlement account.
- Unmatched deposits.
- Manual adjustment account.

Store money as integer kobo in the internal database.

Never use JavaScript floating-point arithmetic for financial calculations.

Use decimal arithmetic when translating amounts to or from a provider API that accepts decimal strings.

Example:

```text
Sale price:                 25000000 kobo
Platform commission (10%):   2500000 kobo
Seller entitlement:         22500000 kobo
```

Ledger entries must never be edited or deleted. Corrections must be made through compensating entries.

## 7.7 Wallet

Each user has an internal wallet view.

Wallet screens must display:

- Available balance.
- Pending balance.
- Funds held for transactions.
- Total earnings.
- Total withdrawals.
- Transaction history.
- Withdrawal history.
- Payment history.

Do not treat the wallet's displayed balance as an independent source of truth. It must be derived from ledger entries and transaction status.

### Wallet funding

If Bachs virtual accounts are used for wallet funding:

1. Create or retrieve the user's approved virtual account using the correct Bachs account model.
2. Display account name, bank name and account number.
3. Explain how to transfer money.
4. Receive the Bachs webhook.
5. Verify and deduplicate the event.
6. Match the deposit to the correct user.
7. Record the provider fee.
8. Post the appropriate ledger entries.
9. Update the wallet view.

Unmatched deposits must not be credited automatically.

Bachs documents that a live virtual-account deposit cannot be refunded through its API. Therefore, wallet funding must include clear confirmation and support procedures for mistaken transfers.

### Withdrawal

Requirements:

- BVN verification completed.
- Bank account details captured and validated.
- Account name must be checked where supported.
- Withdrawal must not exceed available eligible balance.
- Withdrawal must be idempotent.
- Every withdrawal must have a unique reference.
- Withdrawal status must be tracked.
- Failed payouts must not permanently reduce user balances.
- Manual review must be possible for suspicious withdrawals.

# 8. Collection and OTP authentication

Akube9ja initially supports direct physical collection only.

The platform will not provide integrated logistics in the first release.

## 8.1 Collection scheduling

After confirmed payment:

- Buyer and seller choose an available collection date.
- They choose from predefined time slots.
- The seller confirms the appointment.
- Both parties receive notifications.
- Appointment changes are recorded.

No unrestricted chat is required.

## 8.2 Buyer collection confirmation

At collection, the buyer must confirm receipt using a transaction-specific OTP.

Workflow:

1. Buyer opens the transaction.
2. Buyer selects "Confirm collection".
3. Backend generates a secure OTP.
4. OTP is delivered to the buyer through the configured secure channel.
5. Buyer shares the OTP with the seller at the collection point.
6. Seller enters the OTP into the transaction screen.
7. Backend validates the OTP.
8. If valid, the transaction is marked as collected.
9. Settlement eligibility is triggered.

The seller may initiate the collection-confirmation process but must never be able to confirm collection on behalf of the buyer.

### OTP security

- Cryptographically secure random generation.
- Transaction-specific.
- Single-use.
- Short validity period.
- Limited verification attempts.
- Securely hashed at rest.
- Rate-limited issuance and validation.
- Invalidate previous OTPs when a new one is issued.
- Record generation, delivery, attempts and successful use.
- Prevent replay.
- Never expose OTPs in logs or analytics.

Suggested starting configuration: 6-digit OTP, 10-minute expiry and a maximum of five attempts. These settings must be configurable.

# 9. Cancellation, disputes and refunds

## 9.1 Buyer cancellation

A buyer may cancel after payment but before collection, subject to the published cancellation rules.

The system must record:
- Who initiated cancellation.
- Reason.
- Time.
- Transaction status.
- Whether collection was scheduled.
- Refund eligibility.
- Refund outcome.

## 9.2 Seller no-show / buyer no-show

If the buyer fails to attend the agreed collection:

- Record the missed appointment.
- Notify both parties.
- Give the buyer the configured collection window.
- Allow the seller to request cancellation after the window expires.
- Route refund and seller compensation treatment through the approved policy.

Proposed initial default collection window: 48 hours after the agreed appointment. This remains a business-policy decision requiring final approval.

## 9.3 Item materially different from listing

If the item is materially different from the listing, the buyer can:

- Reject the item and initiate a dispute/refund request.
- Accept a revised price proposed by the seller.

A revised price must require explicit buyer approval before any settlement adjustment.

## 9.4 Dispute management

Dispute statuses:

- `opened`
- `awaiting_evidence`
- `under_review`
- `resolved_buyer`
- `resolved_seller`
- `refund_approved`
- `closed`

Administrators must be able to:
- View the original listing.
- View listing photographs.
- View transaction history.
- View collection appointment records.
- View OTP audit events without exposing the OTP itself.
- Review evidence submitted by both parties.
- Record the resolution.
- Trigger an authorised refund or adjustment.
- Record the reason for the decision.

# 10. Seller reputation and violation policy

The system must maintain a seller integrity record.

Substantiated misrepresentation incidents count against a seller.

Policy:

- Three substantiated listing-misrepresentation incidents result in removal of the affected listing.
- If three of a seller's listings are removed under this policy, the seller's marketplace privileges are suspended.
- The seller can appeal.
- Ordinary buyer change of mind must not count as a seller violation.
- Normal seller cancellations must not automatically count as misrepresentation.

Store:
- Violation type.
- Listing ID.
- Evidence.
- Review outcome.
- Administrator responsible.
- Appeal status.
- Date of decision.

# 11. User profiles and ratings

Each public profile displays:

- Display name.
- Profile picture.
- General location.
- Membership date.
- Identity-verified badge.
- Completed transactions.
- Average seller rating.
- Reviews.

Do not display:
- NIN.
- BVN.
- Bank account number.
- Full residential address.
- Private verification records.

Only completed transactions can produce transaction-based reviews.

Prevent duplicate reviews for the same transaction.

# 12. Admin dashboard

Build a separate protected admin interface.

## 12.1 Dashboard overview

Display:
- Total users.
- Verified users.
- Active listings.
- Completed transactions.
- Pending transactions.
- Disputes.
- Total transaction value.
- Commission revenue.
- Failed payments.
- Pending withdrawals.
- Suspended users.

## 12.2 Administration modules

1. User management.
2. Seller management.
3. Listing management.
4. Category management.
5. Offers and transactions.
6. Payments and provider reconciliation.
7. Wallet and ledger.
8. Withdrawals.
9. Disputes and refunds.
10. Violations and appeals.
11. Commission configuration.
12. Notification management.
13. Reports and analytics.
14. Admin user and permissions.
15. Audit logs.

Financial adjustments must require a reason, an authorised administrator and an audit record. High-risk actions should require maker-checker approval.

# 13. Database design

Use Supabase PostgreSQL.

All tables must have UUID primary keys, appropriate timestamps and indexes.

## 13.1 Core tables

### `profiles`
- id
- auth_user_id
- first_name
- last_name
- display_name
- email
- phone
- profile_image
- state
- lga
- membership_date
- account_status
- created_at
- updated_at

### `user_verifications`
- id
- user_id
- verification_type
- provider
- provider_reference
- status
- consent_timestamp
- consent_version
- verified_at
- failure_reason_code
- created_at

Do not store unnecessary raw identity information.

### `user_roles`
- id
- user_id
- role
- created_at

### `categories`
- id
- name
- parent_id
- slug
- status
- sort_order

### `listings`
- id
- seller_id
- category_id
- title
- slug
- description
- condition
- price_kobo
- minimum_price_kobo
- state
- lga
- location_description
- status
- published_at
- expires_at
- created_at
- updated_at

### `listing_images`
- id
- listing_id
- cloudinary_asset_id
- secure_url
- sort_order
- width
- height
- created_at

### `favourites`
- id
- user_id
- listing_id
- created_at

### `offers`
- id
- listing_id
- buyer_id
- seller_id
- amount_kobo
- parent_offer_id
- status
- expires_at
- created_at
- updated_at

### `transactions`
- id
- listing_id
- buyer_id
- seller_id
- accepted_offer_id
- sale_amount_kobo
- commission_rate
- commission_amount_kobo
- seller_amount_kobo
- currency
- status
- payment_deadline
- collection_deadline
- completed_at
- created_at
- updated_at

### `payments`
- id
- transaction_id
- provider
- provider_payment_id
- provider_reference
- amount_kobo
- currency
- status
- processing_fee_kobo
- confirmed_at
- created_at

### `wallets`
- id
- user_id
- currency
- created_at

### `ledger_accounts`
- id
- account_code
- account_name
- account_type
- owner_user_id
- currency
- created_at

### `ledger_transactions`
- id
- reference
- source_type
- source_id
- description
- status
- created_at

### `ledger_entries`
- id
- ledger_transaction_id
- ledger_account_id
- debit_kobo
- credit_kobo
- created_at

### `virtual_accounts`
- id
- user_id
- provider
- provider_account_id
- account_number_encrypted
- account_name
- bank_name
- currency
- status
- created_at

### `provider_webhook_events`
- id
- provider
- provider_event_id
- event_type
- payload_hash
- processing_status
- received_at
- processed_at

### `collection_appointments`
- id
- transaction_id
- proposed_by
- collection_date
- time_slot
- status
- confirmed_at
- created_at

### `pickup_otps`
- id
- transaction_id
- buyer_id
- otp_hash
- expires_at
- attempts
- max_attempts
- used_at
- created_at

### `withdrawals`
- id
- user_id
- amount_kobo
- fee_kobo
- bank_account_id
- provider
- provider_reference
- status
- requested_at
- completed_at

### `bank_accounts`
- id
- user_id
- provider_destination_id
- bank_code
- account_number_encrypted
- account_name
- verification_status
- created_at

### `refunds`
- id
- transaction_id
- amount_kobo
- reason
- status
- provider_reference
- approved_by
- created_at
- completed_at

### `disputes`
- id
- transaction_id
- opened_by
- reason
- description
- status
- resolution
- resolved_by
- created_at
- resolved_at

### `listing_violations`
- id
- listing_id
- seller_id
- violation_type
- evidence
- status
- reviewed_by
- created_at

### `seller_appeals`
- id
- seller_id
- violation_id
- reason
- status
- reviewed_by
- created_at

### `reviews`
- id
- transaction_id
- reviewer_id
- reviewed_user_id
- rating
- comment
- created_at

### `notifications`
- id
- user_id
- notification_type
- title
- message
- read_at
- created_at

### `audit_logs`
- id
- actor_id
- action
- entity_type
- entity_id
- before_data
- after_data
- ip_address
- created_at

## 13.2 Database integrity rules

- Enforce foreign keys.
- Add unique constraints to provider event IDs.
- Add unique constraints to transaction references.
- Prevent duplicate reviews.
- Prevent multiple active reservations for one listing.
- Ensure each ledger transaction balances.
- Restrict direct client writes to sensitive tables.
- Use database functions for atomic financial operations.
- Add indexes to frequently queried fields.
- Use soft deletion where audit or legal retention requires it.
- Define retention and deletion policies for personal information.

# 14. API structure

Use versioned route handlers.

Suggested endpoints:

## Authentication
- `POST /api/v1/auth/register`
- `POST /api/v1/auth/logout`
- `GET /api/v1/auth/me`

## Verification
- `POST /api/v1/verification/nin`
- `POST /api/v1/verification/bvn`
- `GET /api/v1/verification/status`
- `POST /api/v1/webhooks/zeeh`

## Listings
- `POST /api/v1/listings`
- `GET /api/v1/listings`
- `GET /api/v1/listings/:id`
- `PATCH /api/v1/listings/:id`
- `DELETE /api/v1/listings/:id`
- `POST /api/v1/listings/:id/report`

## Offers
- `POST /api/v1/offers`
- `GET /api/v1/offers/:id`
- `POST /api/v1/offers/:id/accept`
- `POST /api/v1/offers/:id/reject`
- `POST /api/v1/offers/:id/counter`

## Transactions
- `GET /api/v1/transactions`
- `GET /api/v1/transactions/:id`
- `POST /api/v1/transactions/:id/cancel`

## Payments
- `POST /api/v1/transactions/:id/pay`
- `GET /api/v1/payments/:id`
- `POST /api/v1/webhooks/bachs`

## Collection
- `POST /api/v1/transactions/:id/appointments`
- `POST /api/v1/transactions/:id/appointments/confirm`
- `POST /api/v1/transactions/:id/pickup-otp`
- `POST /api/v1/transactions/:id/confirm-pickup`

## Wallet
- `GET /api/v1/wallet`
- `GET /api/v1/wallet/transactions`
- `POST /api/v1/wallet/virtual-account`
- `POST /api/v1/wallet/withdraw`

## Disputes
- `POST /api/v1/transactions/:id/disputes`
- `GET /api/v1/disputes/:id`
- `POST /api/v1/disputes/:id/evidence`

## Admin
- `GET /api/v1/admin/dashboard`
- `GET /api/v1/admin/users`
- `PATCH /api/v1/admin/users/:id`
- `GET /api/v1/admin/listings`
- `PATCH /api/v1/admin/listings/:id`
- `GET /api/v1/admin/transactions`
- `GET /api/v1/admin/disputes`
- `POST /api/v1/admin/disputes/:id/resolve`
- `GET /api/v1/admin/ledger`
- `GET /api/v1/admin/reconciliation`

All endpoints must implement authentication, authorisation, validation, rate limits and structured error responses.

# 15. Supabase security requirements

Enable RLS on all user-facing tables.

Examples:

- Users can read and update their own permitted profile fields.
- Users can read public listings.
- Only verified users can publish listings.
- Sellers can update only their own listings.
- Buyers and sellers can read only their own transactions.
- Buyers cannot change payment status.
- Sellers cannot change collection-confirmation status.
- Users cannot modify ledger entries.
- Users cannot modify verification outcomes.
- Only authorised administrators can access admin data.
- Provider webhooks use server-side service credentials.
- Service-role credentials must never be sent to the browser.

Write and test RLS policies before building the corresponding UI.

# 16. Frontend page inventory

## Public pages
- Home.
- Marketplace.
- Search results.
- Category page.
- Listing details.
- Public seller profile.
- About.
- How it works.
- Safety and trust.
- Terms and conditions.
- Privacy policy.
- Prohibited items.
- Contact and support.

## Authentication pages
- Sign up.
- Login.
- Forgot password.
- Email verification.
- Phone verification where required.

## Onboarding pages
- Complete profile.
- NIN verification.
- Verification result.
- Wallet introduction.
- Account completion.

## Buyer pages
- Buyer dashboard.
- Saved listings.
- Offers sent.
- Purchases.
- Payment screen.
- Collection scheduling.
- Confirm collection.
- Disputes.
- Reviews.

## Seller pages
- Seller dashboard.
- Create listing.
- Edit listing.
- My listings.
- Offers received.
- Sales.
- Collection appointments.
- Wallet.
- Withdrawal.
- Sales history.

## Admin pages
- Admin login.
- Dashboard.
- Users.
- Sellers.
- Listings.
- Categories.
- Transactions.
- Payments.
- Wallet and ledger.
- Reconciliation.
- Withdrawals.
- Disputes.
- Appeals.
- Reports.
- Settings.
- Audit logs.

# 17. User experience requirements

- Mobile-first responsive design.
- Fast loading on slower Nigerian mobile networks.
- Clear Nigerian naira formatting.
- Accessible forms and validation messages.
- Loading, empty, error and success states on every data-driven screen.
- No misleading payment-success screens.
- Clear transaction status indicators.
- Clear cancellation and dispute policies before payment.
- Image optimisation and lazy loading.
- Search and filters must work on mobile.
- Do not expose private seller or buyer information unnecessarily.

# 18. Notifications

The platform must support:

- Account registration.
- NIN verification result.
- BVN verification result.
- New offer.
- Counteroffer.
- Offer acceptance.
- Offer rejection.
- Payment confirmation.
- Collection appointment request.
- Collection appointment confirmation.
- Collection reminder.
- OTP delivery.
- Collection confirmation.
- Transaction completion.
- Cancellation.
- Dispute opened.
- Dispute resolution.
- Withdrawal request.
- Withdrawal completion.
- Account suspension or appeal decision.

Use an internal notification table as the source of truth. Email and SMS delivery should be handled by separate notification adapters.

# 19. Security and compliance

The development must include:

- Nigeria Data Protection Act compliance.
- Privacy notice and explicit consent.
- Data minimisation.
- Encryption in transit and at rest.
- Secure password and session management.
- Rate limiting.
- CSRF protection where applicable.
- Input validation and output encoding.
- Secure file upload validation.
- Webhook signature validation.
- Idempotent payment processing.
- Immutable financial audit trails.
- Admin RBAC.
- Maker-checker approval for sensitive financial actions.
- Backup and recovery procedures.
- Security event monitoring.
- Retention and deletion policies.

Do not store raw card details.

Before launch, obtain legal and provider confirmation on the regulatory structure for safeguarding buyer funds, marketplace settlement, wallet functionality and refunds.

# 20. Testing requirements

## Unit testing
Test:
- Commission calculations.
- Seller entitlement calculations.
- Offer validation.
- Listing ownership.
- Transaction state transitions.
- OTP generation and validation.
- Cancellation rules.
- Seller violation counts.
- Ledger balancing.
- Withdrawal eligibility.

## Integration testing
Test:
- Supabase Auth.
- Supabase RLS.
- Cloudinary uploads.
- Zeeh verification adapter.
- Bachs virtual account creation.
- Bachs payment webhooks.
- Bachs payout adapter.
- Notification delivery.

## End-to-end testing
Test the complete journey:

1. Register.
2. Verify NIN.
3. Create a listing.
4. Receive an offer.
5. Accept the offer.
6. Buyer pays.
7. Payment is confirmed.
8. Buyer and seller schedule collection.
9. Buyer receives OTP.
10. Seller enters OTP.
11. Transaction is marked collected.
12. Seller settlement becomes eligible.
13. Seller withdraws eligible proceeds.
14. Buyer and seller can review the transaction.

Also test:
- Duplicate webhooks.
- Delayed webhooks.
- Incorrect payment amounts.
- Two buyers attempting to purchase the same item.
- Invalid OTP.
- Expired OTP.
- Excessive OTP attempts.
- Seller attempting to confirm pickup without buyer OTP.
- Buyer cancellation.
- Seller no-show.
- Buyer no-show.
- Refund failure.
- Provider downtime.
- Unmatched virtual-account deposits.

No financial feature is complete until its failure cases have been tested.

# 21. Deployment and environments

Use three environments:

### Development
- Local Next.js application.
- Supabase development project.
- Cloudinary development configuration.
- Bachs sandbox.
- Zeeh sandbox.

### Staging
- Vercel preview deployment.
- Separate Supabase staging project.
- Separate Cloudinary staging configuration.
- Provider sandbox credentials.
- Test accounts and synthetic transactions.

### Production
- Vercel production deployment.
- Production Supabase project.
- Production Cloudinary configuration.
- Approved live provider credentials.
- Monitoring and alerting.
- Database backups.
- Restricted administrative access.

Never use production credentials in development or staging.

# 22. AI coding-agent execution instructions

The AI coding agent must follow these instructions throughout development.

## 22.1 Development behaviour

1. Read this entire Technical PRD before writing code.
2. Produce an implementation plan before modifying the project.
3. Build in small, independently testable modules.
4. Use TypeScript strict mode.
5. Follow a consistent folder structure.
6. Generate Supabase migrations for all schema changes.
7. Write RLS policies alongside the tables they protect.
8. Create unit tests for business-critical logic.
9. Create integration tests for external services.
10. Do not invent provider API endpoints or payload formats.
11. Do not hard-code secrets.
12. Do not bypass authentication or authorisation to make a screen work.
13. Do not use mock data in production.
14. Clearly label all temporary mock integrations.
15. Maintain a README and environment-variable documentation.
16. Keep an implementation checklist updated.
17. Do not mark a feature complete until its acceptance tests pass.

## 22.2 Recommended project structure

```text
akube9ja/
├── app/
│   ├── (public)/
│   ├── (auth)/
│   ├── (onboarding)/
│   ├── (buyer)/
│   ├── (seller)/
│   ├── admin/
│   └── api/
│       └── v1/
├── components/
│   ├── ui/
│   ├── marketplace/
│   ├── listings/
│   ├── offers/
│   ├── transactions/
│   ├── wallet/
│   └── admin/
├── lib/
│   ├── supabase/
│   ├── cloudinary/
│   ├── providers/
│   │   ├── zeeh/
│   │   └── bachs/
│   ├── auth/
│   ├── validation/
│   ├── money/
│   └── notifications/
├── modules/
│   ├── users/
│   ├── verification/
│   ├── marketplace/
│   ├── offers/
│   ├── transactions/
│   ├── payments/
│   ├── wallet/
│   ├── ledger/
│   ├── collection/
│   ├── disputes/
│   └── administration/
├── supabase/
│   ├── migrations/
│   ├── seed.sql
│   └── tests/
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
├── types/
├── docs/
├── .env.example
├── package.json
└── README.md
```

## 22.3 Environment variables

Create `.env.example` with placeholders only.

```env
NEXT_PUBLIC_APP_URL=
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

ZEEH_BASE_URL=
ZEEH_API_KEY=
ZEEH_API_SECRET=
ZEEH_WEBHOOK_SECRET=

BACHS_BASE_URL=
BACHS_API_KEY=
BACHS_WEBHOOK_SECRET=

EMAIL_PROVIDER_API_KEY=
SMS_PROVIDER_API_KEY=

SENTRY_DSN=
```

Only expose variables prefixed with `NEXT_PUBLIC_` when they are explicitly safe for browser use. Confirm the actual Zeeh and Bachs authentication variables against their issued credentials and documentation.

# 23. Build phases

### Phase 1 — Foundation
- Next.js project setup.
- Supabase project connection.
- Authentication.
- User profiles.
- Database migrations.
- RLS policies.
- Application layout and design system.

### Phase 2 — Identity and marketplace
- Zeeh integration adapter.
- NIN verification.
- Listing creation.
- Cloudinary integration.
- Marketplace browsing.
- Search and filters.
- Public seller profiles.

### Phase 3 — Offers and transactions
- Offer engine.
- Counteroffers.
- Transaction creation.
- Reservation controls.
- Transaction state machine.

### Phase 4 — Wallet and payments
- Ledger.
- Bachs integration adapter.
- Virtual-account handling.
- Payment webhooks.
- Deposit reconciliation.
- Settlement eligibility.
- BVN verification.
- Withdrawal workflow.

### Phase 5 — Collection and trust
- Collection scheduling.
- OTP generation and validation.
- Buyer confirmation.
- Disputes and refunds.
- Reviews.
- Seller violations and appeals.

### Phase 6 — Administration and launch
- Admin dashboard.
- RBAC.
- Financial reporting.
- Audit logs.
- Security testing.
- Performance testing.
- Staging acceptance.
- Production readiness review.

# 24. MVP acceptance criteria

The MVP is acceptable only when:

- A user can register and log in.
- A user can complete NIN verification.
- An unverified user cannot buy or list.
- A verified user can create and manage listings.
- Users can search and discover listings.
- Buyers can submit offers.
- Sellers can accept, reject and counter offers.
- An accepted offer can create a transaction.
- Payment confirmation is based on a verified provider event.
- Duplicate payment events cannot credit a transaction twice.
- The ledger balances for every posted financial transaction.
- The buyer and seller can schedule collection.
- A seller cannot confirm collection without a valid buyer OTP.
- OTPs cannot be reused.
- Seller proceeds cannot become eligible before authenticated collection.
- BVN verification is required for withdrawal.
- Withdrawals are tracked and reconciled.
- Disputes can be opened and reviewed.
- Administrators can manage listings and users.
- All financial and administrative actions are auditable.
- RLS and security tests pass.
- The application works on mobile, tablet and desktop.

# 25. Decisions required before production

These are explicit project gates. The AI agent must not silently invent answers.

1. **Bachs safeguarding arrangement:** Can Bachs support the required protected-funds holding and controlled release model for Akube9ja? What legal structure and account configuration are required?
2. **Bachs seller payouts:** Should sellers use connected accounts, and can the approved setup release seller proceeds only after collection confirmation?
3. **Bachs refunds:** What approved refund or reversal process applies to order payments and wallet funding?
4. **Zeeh API:** Obtain current NIN and BVN API documentation, consent requirements, sandbox credentials, webhook signing rules and production approval.
5. **Payment deadline:** How long does a buyer have to pay after an offer is accepted?
6. **Collection window:** Confirm the proposed 48-hour no-show period.
7. **Cancellation:** Define refund treatment for buyer cancellations and seller cancellations.
8. **Dispute timeline:** Define how long buyers can report an item that materially differs from its listing.
9. **OTP delivery:** Confirm SMS, email or another secure delivery method.
10. **Prohibited categories:** Approve the initial prohibited-item policy.
11. **Native apps:** Confirm whether native mobile applications are a later phase or a first-release requirement.
12. **Data retention:** Approve retention periods for identity, payment, dispute and audit records.

---

# Final instruction to the AI coding agent

Build Akube9ja as a production-minded marketplace, not a static demonstration.

Prioritise correctness of authentication, identity verification, transaction state, payment reconciliation, ledger integrity, collection authentication and access control over visual polish.

Where provider documentation or commercial approval is missing, implement a clearly defined adapter interface and a test mock. Do not simulate successful live payments, identity checks, refunds or withdrawals.

The platform must be modular, secure, auditable, maintainable and capable of scaling across Nigeria.

**The first deliverable must be the architecture plan, database ERD, migration plan, route map, screen inventory and development task breakdown. Do not begin implementing all modules in one unreviewed code-generation step.**