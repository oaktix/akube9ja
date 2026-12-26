# Akube9ja: Setup To-Do

Do Part 1 in order. Never put real keys or passwords in this file, because it can end up on GitHub.

## Part 1: Go live with the new code

### 1. Get your Numa details
In the Numa console (https://numaconnect.vercel.app):

- [ ] **Senders:** connect your WhatsApp number by scanning the QR code. Copy the sender's ID (a long UUID, not the phone number).
- [ ] **API Keys:** create a key and copy it. It is shown only once.
- [ ] **API Keys:** assign your sender to that key, or sending will fail with `unauthorized_sender`.

### 2. Generate new secrets
The old ones were in the source code, so replace them. Run these in the project folder:

```powershell
# AUTH_SECRET
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# VAPID public and private keys (for push notifications)
npx web-push generate-vapid-keys
```

- [ ] New `AUTH_SECRET` generated
- [ ] New VAPID key pair generated

Do this before anyone verifies a NIN or BVN. Changing `AUTH_SECRET` later breaks the check that stops one NIN or BVN being used on two accounts.

### 3. Add the keys in both places
Put them in `.env.local` and in Vercel (Project > Settings > Environment Variables).

| Key | Value |
|---|---|
| `NUMA_BASE_URL` | `https://numaconnect.vercel.app` |
| `NUMA_API_KEY` | From step 1 |
| `NUMA_SENDER_ID` | Sender UUID from step 1 |
| `NUMA_WEBHOOK_SECRET` | From step 6 (leave it until then) |
| `AUTH_SECRET` | From step 2 |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Public key from step 2 |
| `VAPID_PRIVATE_KEY` | Private key from step 2 |

- [ ] Added to `.env.local`
- [ ] Added to Vercel
- [ ] In Vercel, `NEXTAUTH_URL` is your real site address (it is used for links in WhatsApp messages)

### 4. Create your admin login
The old hardcoded admin login no longer works. Use the email already on your admin profile:

```powershell
$env:ADMIN_EMAIL="your-admin-email"
$env:ADMIN_PASSWORD="a-new-password-of-12-or-more-characters"
npm run admin:set
Remove-Item Env:ADMIN_PASSWORD
```

- [ ] It printed `Admin ready`

### 5. Deploy
The changes are not committed yet. Review them, then commit and push:

```powershell
git status
git add -A
git commit -m "Replace Rimbra with Numa and secure the app"
git push
```

- [ ] `.env.local` is NOT in the `git status` list
- [ ] The Vercel deployment succeeded

### 6. Connect the Numa webhook
- [ ] In Numa > Webhooks, register `https://<your-domain>/api/webhooks/numa`
- [ ] Save its signing secret as `NUMA_WEBHOOK_SECRET` in `.env.local` and Vercel
- [ ] Redeploy in Vercel, because new keys only apply to new deployments

### 7. Lock down the database
Do this right after the new code is live. Until then, anyone can read your user profiles and phone-code records.

- [ ] In Supabase > SQL Editor, paste and run all of `supabase/migrations/018_security_lockdown.sql`
- [ ] It finished without errors or a warning about duplicate NIN/BVN values
- [ ] Then run all of `supabase/migrations/019_preferences_and_saved_items.sql` (hearts and notification preferences cannot save without it)

**Do not re-run `schema.sql` or older migrations after this.** They reopen the security holes. If you ever do, run 018 again.

### 8. Clean up
Once a WhatsApp code has arrived through Numa:

- [ ] Delete `RIMBRA_NOTIFY_KEY`, `RIMBRA_WHATSAPP_FROM`, `RIMBRA_WEBHOOK_SECRET` and `PUSH_NOTIFICATION_SECRET` from `.env.local` and Vercel
- [ ] Revoke the old key in Rimbra

## Part 2: Test it
Use two accounts, one buyer and one seller, with different phone numbers and NINs.

- [ ] Sign up, and receive the WhatsApp code
- [ ] Log out, then log back in
- [ ] Reset a password with "Forgot password"
- [ ] Verify a NIN, refresh, and check it is still verified
- [ ] Edit your address in Settings, refresh, and check it saved
- [ ] Seller: create a listing with a photo
- [ ] Buyer: make an offer. Seller: counter. Buyer: accept
- [ ] Make another offer and cancel it
- [ ] Buyer: fund the order (test money) and see the seller's real address
- [ ] Buyer: tick the inspection boxes and receive the collection code. Seller: enter it
- [ ] Open a dispute, then decide it from the admin page
- [ ] Admin: sign in at `/admin/login` and check that Users, KYC and Ledger load

### If something fails
| Problem | Check |
|---|---|
| "We could not send your WhatsApp code" | Numa keys in Vercel, whether you redeployed, and whether the sender is connected |
| `unauthorized_sender` in the logs | Assign the sender to your API key in Numa |
| `sender_disconnected` in the logs | Scan the QR code again in Numa > Senders |
| Webhook returns 401 | `NUMA_WEBHOOK_SECRET` does not match Numa |
| Webhook returns 503 | `NUMA_WEBHOOK_SECRET` is missing, or you have not redeployed |
| Disputes fail to load | Step 7 has not been run |
| Codes or NIN checks say "Something went wrong" | `AUTH_SECRET` is missing or shorter than 32 characters |

Vercel errors are under Project > Logs.

## Part 3: Before taking real money
**Do not accept real payments until all of these are done.**

- [ ] Choose a payment provider
- [ ] Remove the test wallet funding (`src/app/api/wallet/fund/route.ts`) and the automatic top-up in `src/app/api/escrow/create/route.ts`
- [ ] Credit wallets only from the provider's signed payment webhook
- [ ] Take the price and seller from the database at checkout, not from the browser
- [ ] Stop orders completing unless they are funded and the server has checked the collection code
- [ ] Move each money action into a single database transaction, so it cannot half-finish or run twice
- [ ] Build real withdrawals and refunds
- [ ] Make dispute decisions move the money
- [ ] Remove the default wallet PIN `1234`, store PINs hashed, and limit wrong attempts
- [ ] Confirm that a NIN belongs to the person using it (code to the NIN's phone, or a face match)

## Part 4: Smaller things left
- [x] Notification preferences save (needs migration 019)
- [x] Saved items (hearts) save (needs migration 019)
- [x] Item pages show real reviews
- [x] The "higher bid" banner appears for buyers
- [ ] Emails are not sent until `DELIVRIE_API_KEY` is set
- [ ] Rebuild the database migrations into one clean set
