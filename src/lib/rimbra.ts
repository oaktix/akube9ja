/**
 * Rimbra Social Notifications API Client for Akube9ja
 * Official Documentation: https://rimbra.app/docs/whatsapp-api
 * Webhooks Guide: https://rimbra.app/docs/webhooks-guide
 *
 * Handles WhatsApp transactional alerts for Akube9ja:
 * - New offers on listings
 * - Counter-offers
 * - Offer acceptances
 * - Escrow payment deposits & protected custody
 * - 6-Digit handshake OTP verifications & wallet payouts
 * - Negotiation cancellations
 * - Higher bid alerts for competing buyers
 *
 * Automatically switches to mock mode when RIMBRA_NOTIFY_KEY is not configured.
 */

import crypto from "crypto";
import { createAdminClient } from "@/lib/supabase/admin";

const RIMBRA_API_BASE = "https://api.rimbra.app/ntf/v1";

export interface SendWhatsAppOptions {
  to: string; // E.164 phone number, e.g. +2348012345678
  text: string;
  from?: string; // Optional linked WhatsApp number
  mediaUrl?: string; // Optional image/document/audio URL
  mediaType?: "image" | "video" | "audio" | "document";
}

export interface SendWhatsAppResponse {
  success: boolean;
  id?: string;
  status?: "queued" | "sent" | "failed" | "mocked";
  error?: string;
  mocked?: boolean;
}

/**
 * Checks if live Rimbra API credentials are configured.
 */
export function isRimbraConfigured(): boolean {
  const key = process.env.RIMBRA_NOTIFY_KEY;
  return typeof key === "string" && key.trim().length > 10;
}

/**
 * Formats a phone number to standard E.164 format.
 * Examples:
 * - "09075524434" -> "+2349075524434"
 * - "08012345678" -> "+2348012345678"
 * - "+2348012345678" -> "+2348012345678"
 * - "2348012345678" -> "+2348012345678"
 */
export function formatPhoneToE164(phone: string, defaultCountryCode = "234"): string | null {
  if (!phone || typeof phone !== "string") return null;

  // Strip all whitespace, hyphens, and non-digit characters except leading +
  let cleaned = phone.replace(/[\s\-\(\)]/g, "").trim();

  if (cleaned.startsWith("+")) {
    const digits = cleaned.slice(1).replace(/\D/g, "");
    return digits.length >= 8 ? `+${digits}` : null;
  }

  const digits = cleaned.replace(/\D/g, "");

  // Nigerian standard 11-digit local mobile: 080..., 090..., 070..., 081..., 091...
  if (digits.startsWith("0") && digits.length === 11) {
    return `+${defaultCountryCode}${digits.slice(1)}`;
  }

  // Already prefixed with country code without plus: 23480...
  if (digits.startsWith(defaultCountryCode) && digits.length >= 12) {
    return `+${digits}`;
  }

  // Fallback: 10-digit number without leading 0
  if (digits.length === 10) {
    return `+${defaultCountryCode}${digits}`;
  }

  if (digits.length >= 8) {
    return `+${digits}`;
  }

  return null;
}

/**
 * Sends a WhatsApp message via Rimbra API (POST https://api.rimbra.app/ntf/v1/messages).
 * Falls back to development mock mode if RIMBRA_NOTIFY_KEY is not set.
 */
export async function sendWhatsAppMessage(options: SendWhatsAppOptions): Promise<SendWhatsAppResponse> {
  const apiKey = process.env.RIMBRA_NOTIFY_KEY;
  const fromNumber = options.from || process.env.RIMBRA_WHATSAPP_FROM || undefined;
  const formattedTo = formatPhoneToE164(options.to);

  if (!formattedTo) {
    console.warn(`[Rimbra WhatsApp] Invalid destination phone number: "${options.to}"`);
    return {
      success: false,
      error: `Invalid destination phone number: "${options.to}"`,
    };
  }

  // ─── MOCK MODE (When keys are not yet provided) ───────────────────────────
  if (!isRimbraConfigured()) {
    console.log("------------------------------------------------------------");
    console.log("💬 [RIMBRA WHATSAPP CLIENT - MOCK MODE]");
    if (fromNumber) console.log(`From:    ${fromNumber}`);
    console.log(`To:      ${formattedTo}`);
    console.log(`Text:    ${options.text.replace(/\n/g, "\n         ")}`);
    if (options.mediaUrl) {
      console.log(`Media:   ${options.mediaUrl} (${options.mediaType || "image"})`);
    }
    console.log("Status:  Mock queued (Set RIMBRA_NOTIFY_KEY in .env.local for live WhatsApp delivery)");
    console.log("------------------------------------------------------------");

    return {
      success: true,
      id: `mock_rimbra_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
      status: "mocked",
      mocked: true,
    };
  }

  // ─── LIVE DISPATCH VIA RIMBRA SOCIAL NOTIFICATIONS API ───────────────────
  try {
    const contentPayload: Record<string, any> = {
      text: options.text,
    };

    if (options.mediaUrl) {
      contentPayload.media_url = options.mediaUrl;
      contentPayload.media_type = options.mediaType || "image";
    }

    const bodyPayload: Record<string, any> = {
      channel: "whatsapp",
      to: formattedTo,
      content: contentPayload,
    };

    if (fromNumber) {
      bodyPayload.from = fromNumber;
    }

    const response = await fetch(`${RIMBRA_API_BASE}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey!.trim()}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(bodyPayload),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const errMsg = data.error || data.detail || `HTTP ${response.status}`;
      console.error("[Rimbra WhatsApp] Dispatch error:", errMsg, data);
      return {
        success: false,
        error: errMsg,
      };
    }

    console.info(`[Rimbra WhatsApp] Dispatched to ${formattedTo} -> Message ID: ${data.id || "queued"}`);
    return {
      success: true,
      id: data.id,
      status: data.status || "queued",
      mocked: false,
    };
  } catch (err: any) {
    console.error("[Rimbra WhatsApp] Network exception:", err);
    return {
      success: false,
      error: err.message || "Failed to dispatch WhatsApp message via Rimbra",
    };
  }
}

/**
 * Sends a WhatsApp notification to a user by looking up their phone number in Supabase profiles.
 */
export async function sendWhatsAppToUser(
  userId: string,
  text: string,
  mediaOptions?: { mediaUrl?: string; mediaType?: "image" | "video" | "audio" | "document" }
): Promise<SendWhatsAppResponse> {
  try {
    const supabase = createAdminClient();
    const { data: profile } = await supabase
      .from("profiles")
      .select("phone_number, full_name")
      .eq("id", userId)
      .maybeSingle();

    if (!profile?.phone_number) {
      return {
        success: false,
        error: `User ${userId} does not have a phone number registered.`,
      };
    }

    return await sendWhatsAppMessage({
      to: profile.phone_number,
      text,
      mediaUrl: mediaOptions?.mediaUrl,
      mediaType: mediaOptions?.mediaType,
    });
  } catch (err: any) {
    console.warn(`[Rimbra WhatsApp] Failed to look up user ${userId} for WhatsApp:`, err);
    return {
      success: false,
      error: err.message,
    };
  }
}

/**
 * Verifies the cryptographic HMAC-SHA256 signature from Rimbra Webhooks.
 *
 * Rimbra Webhook Spec:
 * - Header: X-Rimbra-Timestamp
 * - Header: X-Rimbra-Signature (format: sha256=<hex>)
 * - Signature string: `${timestamp}.${rawBody}`
 */
export function verifyRimbraWebhook(
  rawBody: string,
  headers: Record<string, string | string[] | undefined>,
  secret?: string
): boolean {
  const signingSecret = secret || process.env.RIMBRA_WEBHOOK_SECRET;
  if (!signingSecret) {
    console.warn("[Rimbra Webhook] No RIMBRA_WEBHOOK_SECRET configured; skipping signature verification in development.");
    return true;
  }

  const rawTimestamp = headers["x-rimbra-timestamp"];
  const timestamp = Array.isArray(rawTimestamp) ? rawTimestamp[0] : rawTimestamp;

  if (!timestamp) {
    return false;
  }

  // 5 minute replay attack prevention window
  const ageSeconds = Math.abs(Date.now() / 1000 - Number(timestamp));
  if (ageSeconds > 300) {
    console.warn(`[Rimbra Webhook] Request timestamp expired (age: ${ageSeconds}s)`);
    return false;
  }

  const rawSig = headers["x-rimbra-signature"];
  const given = (Array.isArray(rawSig) ? rawSig[0] : rawSig) || "";

  const expected =
    "sha256=" +
    crypto
      .createHmac("sha256", signingSecret.trim())
      .update(`${timestamp}.${rawBody}`)
      .digest("hex");

  if (given.length !== expected.length) {
    return false;
  }

  return crypto.timingSafeEqual(Buffer.from(given), Buffer.from(expected));
}

// ============================================================================
// BRANDED TRANSACTIONAL WHATSAPP NOTIFICATION TEMPLATES
// ============================================================================

const APP_URL = process.env.NEXTAUTH_URL || "https://akube9ja.vercel.app";

/**
 * 1. Alert Seller when a new offer is made by a buyer.
 */
export async function sendWhatsAppOfferCreated(params: {
  sellerUserId: string;
  buyerName: string;
  listingTitle: string;
  amountNaira: string;
}) {
  const text =
    `📦 *New Offer on Akube9ja!*\n\n` +
    `Hello! *${params.buyerName}* just offered *${params.amountNaira}* for your item *"${params.listingTitle}"*.\n\n` +
    `Tap the link below to accept the offer or propose a revised counter-offer:\n` +
    `👉 ${APP_URL}/dashboard/sell\n\n` +
    `_Akube9ja Escrow • 100% Protected Handshake Trading_`;

  return sendWhatsAppToUser(params.sellerUserId, text);
}

/**
 * 2. Alert party when a counter-offer is proposed.
 */
export async function sendWhatsAppCounterOffer(params: {
  targetUserId: string;
  actorName: string;
  isActorSeller: boolean;
  listingTitle: string;
  counterAmountNaira: string;
}) {
  const roleLabel = params.isActorSeller ? "The Seller" : "The Buyer";
  const dashboardUrl = params.isActorSeller ? `${APP_URL}/dashboard/buy` : `${APP_URL}/dashboard/sell`;

  const text =
    `🏷️ *Counter-Offer Received!*\n\n` +
    `${roleLabel} (*${params.actorName}*) counter-offered *${params.counterAmountNaira}* on *"${params.listingTitle}"*.\n\n` +
    `Tap below to review, accept, counter back, or decline:\n` +
    `👉 ${dashboardUrl}\n\n` +
    `_Akube9ja Escrow Protection_`;

  return sendWhatsAppToUser(params.targetUserId, text);
}

/**
 * 3. Alert party when an offer or counter-offer is accepted.
 */
export async function sendWhatsAppOfferAccepted(params: {
  targetUserId: string;
  actorName: string;
  isActorSeller: boolean;
  listingTitle: string;
  acceptedAmountNaira: string;
}) {
  if (params.isActorSeller) {
    // Seller accepted Buyer's offer -> Buyer must fund escrow
    const text =
      `🎉 *Offer Accepted!*\n\n` +
      `Great news! The seller (*${params.actorName}*) accepted your offer of *${params.acceptedAmountNaira}* for *"${params.listingTitle}"*.\n\n` +
      `🔒 *Next Step:* Lock your payment in escrow custody to unlock the seller's physical handover address:\n` +
      `👉 ${APP_URL}/dashboard/buy\n\n` +
      `_Funds are held safely until you physically inspect and approve the item._`;

    return sendWhatsAppToUser(params.targetUserId, text);
  } else {
    // Buyer accepted Seller's counter -> Seller waits for escrow deposit
    const text =
      `🤝 *Counter-Offer Accepted!*\n\n` +
      `*${params.actorName}* accepted your counter-offer of *${params.acceptedAmountNaira}* for *"${params.listingTitle}"*.\n\n` +
      `The buyer has been prompted to deposit payment into protected escrow. We will alert you the moment funds are secured!\n` +
      `👉 ${APP_URL}/dashboard/sell\n\n` +
      `_Akube9ja Escrow Team_`;

    return sendWhatsAppToUser(params.targetUserId, text);
  }
}

/**
 * 4. Alert both parties when escrow payment is funded.
 */
export async function sendWhatsAppEscrowFunded(params: {
  sellerUserId: string;
  buyerUserId: string;
  buyerName: string;
  listingTitle: string;
  amountNaira: string;
}) {
  // Alert Seller
  const sellerText =
    `🔒 *Payment Secured in Escrow!*\n\n` +
    `*${params.buyerName}* has deposited *${params.amountNaira}* into Akube9ja Escrow for *"${params.listingTitle}"*.\n\n` +
    `📍 Your physical handover address is now unlocked for the buyer. Please prepare the item for physical collection and inspection.\n\n` +
    `👉 View collection details: ${APP_URL}/dashboard/sell\n\n` +
    `_Do NOT hand over the item until you verify the buyer's 6-digit OTP code in your terminal._`;

  // Alert Buyer
  const buyerText =
    `🛡️ *Payment Protected in Escrow!*\n\n` +
    `Your payment of *${params.amountNaira}* for *"${params.listingTitle}"* is safely locked in escrow custody.\n\n` +
    `📍 The seller's verified handover address is now unlocked in your dashboard. Inspect the item physically before revealing your single-use 6-digit OTP!\n\n` +
    `👉 Open Collection Terminal: ${APP_URL}/dashboard/buy\n\n` +
    `_Your payment cannot be released until you share your handshake code._`;

  return Promise.allSettled([
    sendWhatsAppToUser(params.sellerUserId, sellerText),
    sendWhatsAppToUser(params.buyerUserId, buyerText),
  ]);
}

/**
 * 5. Alert both parties when handshake OTP is verified and payout is released.
 */
export async function sendWhatsAppCompleted(params: {
  sellerUserId: string;
  buyerUserId: string;
  listingTitle: string;
  netPayoutNaira: string;
}) {
  // Alert Seller (Payout released)
  const sellerText =
    `💰 *Payout Credited to Your Wallet!*\n\n` +
    `The 6-digit handshake OTP for *"${params.listingTitle}"* was verified successfully!\n\n` +
    `Your net payout of *${params.netPayoutNaira}* has been credited to your Akube9ja wallet.\n\n` +
    `👉 Withdraw to your verified bank account: ${APP_URL}/dashboard/wallet\n\n` +
    `_Thank you for selling on Akube9ja!_`;

  // Alert Buyer (Transaction completed)
  const buyerText =
    `✅ *Transaction Completed!*\n\n` +
    `Handshake OTP verified for *"${params.listingTitle}"*. Handover complete!\n\n` +
    `Thank you for using Akube9ja Escrow to protect your purchase.\n` +
    `👉 ${APP_URL}/dashboard/buy`;

  return Promise.allSettled([
    sendWhatsAppToUser(params.sellerUserId, sellerText),
    sendWhatsAppToUser(params.buyerUserId, buyerText),
  ]);
}

/**
 * 6. Alert party when negotiation is cancelled or declined.
 */
export async function sendWhatsAppCancelled(params: {
  targetUserId: string;
  actorName: string;
  listingTitle: string;
  isActorSeller: boolean;
}) {
  const role = params.isActorSeller ? "The seller" : "The buyer";
  const text =
    `❌ *Offer Update on Akube9ja*\n\n` +
    `${role} (*${params.actorName}*) declined or cancelled the negotiation on *"${params.listingTitle}"*.\n\n` +
    `Explore more verified pre-loved deals on the marketplace:\n` +
    `👉 ${APP_URL}/marketplace`;

  return sendWhatsAppToUser(params.targetUserId, text);
}

/**
 * 7. Alert competing buyers about a higher bid.
 */
export async function sendWhatsAppHigherBid(params: {
  buyerUserId: string;
  listingTitle: string;
  newAmountNaira: string;
}) {
  const text =
    `⚠️ *Higher Bid Alert on Akube9ja*\n\n` +
    `Another buyer offered *${params.newAmountNaira}* for *"${params.listingTitle}"*, higher than your current bid.\n\n` +
    `Increase your offer now to secure this item before it sells:\n` +
    `👉 ${APP_URL}/dashboard/buy`;

  return sendWhatsAppToUser(params.buyerUserId, text);
}

/**
 * 8. Alert competing buyers when item is sold to someone else.
 */
export async function sendWhatsAppItemSold(params: {
  buyerUserId: string;
  listingTitle: string;
  soldAmountNaira: string;
}) {
  const text =
    `📦 *Item Sold: "${params.listingTitle}"*\n\n` +
    `The item *"${params.listingTitle}"* was sold for *${params.soldAmountNaira}*. Your pending offer has been closed.\n\n` +
    `Check out other available items:\n` +
    `👉 ${APP_URL}/marketplace`;

  return sendWhatsAppToUser(params.buyerUserId, text);
}

/**
 * 9. Send a 6-digit phone verification OTP via WhatsApp during registration.
 * Used as the phone number verification channel (replaces email verification).
 */
export async function sendVerificationOtpWhatsApp(params: {
  to: string;                 // E.164 phone number, e.g. +2348012345678
  name: string;
  otpCode: string;
}) {
  const { to, name, otpCode } = params;

  const text =
    `🔐 *Akube9ja Account Verification*\n\n` +
    `Hello *${name || "there"}*,\n\n` +
    `Your 6-digit phone verification code is:\n\n` +
    `*${otpCode}*\n\n` +
    `Enter this code in the Akube9ja app to verify your phone number and complete registration.\n\n` +
    `This code expires in *10 minutes*. If you did not request this, please disregard.\n\n` +
    `_Akube9ja Escrow Marketplace_`;

  return sendWhatsAppMessage({
    to,
    text,
  });
}

/**
 * 10. Send a 6-digit collection OTP via WhatsApp to the buyer for physical handover.
 * The OTP is delivered to WhatsApp instead of being displayed in-app.
 */
export async function sendWhatsAppCollectionOtp(params: {
  to: string;                 // E.164 phone number, e.g. +2348012345678
  name: string;
  otpCode: string;
  listingTitle: string;
  sellerName: string;
}) {
  const { to, name, otpCode, listingTitle, sellerName } = params;

  const text =
    `🔐 *Akube9ja Collection OTP*\n\n` +
    `Hello *${name || "there"}*,\n\n` +
    `Your 6-digit collection OTP for *"${listingTitle}"* is:\n\n` +
    `*${otpCode}*\n\n` +
    `Share this code verbally with the seller (*${sellerName}*) during physical handover to release your payment from escrow.\n\n` +
    `This code is *single-use* and valid for *10 minutes*. Do not share it until you have inspected the item.\n\n` +
    `_Akube9ja Escrow Marketplace_`;

  return sendWhatsAppMessage({
    to,
    text,
  });
}

