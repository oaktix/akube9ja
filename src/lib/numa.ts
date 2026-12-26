/**
 * Numa WhatsApp client for Akube9ja (server only).
 * Documentation: https://numaconnect.vercel.app/docs
 *
 * Logs messages instead of sending them when keys are missing in development.
 * In production, missing keys are an error, so a failed send is never reported as delivered.
 */

import crypto from "crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatPhoneToE164 } from "@/lib/phone";
import { wantsNotification } from "@/lib/notificationPrefs";

const DEFAULT_BASE_URL = "https://numaconnect.vercel.app";
const REQUEST_TIMEOUT_MS = 10_000;

export interface SendWhatsAppOptions {
  to: string; // Any Nigerian format or E.164
  text: string;
  mediaUrl?: string;
  mediaType?: "image" | "video" | "audio" | "document";
  /** Reuse the same key to make a repeated send a no-op. */
  idempotencyKey?: string;
}

export interface SendWhatsAppResponse {
  success: boolean;
  id?: string;
  status?: string;
  error?: string;
  mocked?: boolean;
}

export function isNumaConfigured(): boolean {
  return Boolean(process.env.NUMA_API_KEY?.trim() && process.env.NUMA_SENDER_ID?.trim());
}

/** Queues a WhatsApp message via Numa. Success means queued, not yet delivered. */
export async function sendWhatsAppMessage(options: SendWhatsAppOptions): Promise<SendWhatsAppResponse> {
  const to = formatPhoneToE164(options.to);
  if (!to) return { success: false, error: "Invalid destination phone number." };

  if (!isNumaConfigured()) {
    if (process.env.NODE_ENV === "production") {
      console.error("[Numa] NUMA_API_KEY or NUMA_SENDER_ID is not set.");
      return { success: false, error: "WhatsApp messaging is not configured." };
    }
    console.log(`[Numa mock] To ${to}\n${options.text}`);
    return { success: true, id: `mock_${crypto.randomUUID()}`, status: "mocked", mocked: true };
  }

  const baseUrl = (process.env.NUMA_BASE_URL?.trim() || DEFAULT_BASE_URL).replace(/\/+$/, "");
  const body = JSON.stringify({
    sender_id: process.env.NUMA_SENDER_ID!.trim(),
    to,
    ...(options.mediaUrl
      ? { type: options.mediaType || "image", media_url: options.mediaUrl, caption: options.text }
      : { type: "text", text: options.text.slice(0, 4096) }),
    idempotency_key: options.idempotencyKey || crypto.randomUUID(),
  });

  // One retry for network errors and 5xx. The idempotency key prevents duplicate messages.
  let lastError = "Could not reach the WhatsApp service.";
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await fetch(`${baseUrl}/api/v1/messages`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.NUMA_API_KEY!.trim()}`,
          "Content-Type": "application/json",
        },
        body,
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      const data = await response.json().catch(() => ({}));

      if (response.ok && data.success !== false) {
        return { success: true, id: data.message_id, status: data.status || "queued", mocked: false };
      }

      const detail = data.error?.message || data.message || data.error?.code || data.error || data.code;
      lastError = typeof detail === "string" ? detail : `HTTP ${response.status}`;
      console.error("[Numa] Send failed:", response.status, lastError);
      if (response.status < 500) break;
    } catch (err: any) {
      console.error("[Numa] Network error:", err?.message || err);
    }
  }
  return { success: false, error: lastError };
}

/**
 * Sends a WhatsApp notification to a user by looking up their phone number in Supabase profiles.
 * Respects the user's preferences, so send security codes with sendWhatsAppMessage instead.
 */
export async function sendWhatsAppToUser(
  userId: string,
  text: string,
  mediaOptions?: { mediaUrl?: string; mediaType?: "image" | "video" | "audio" | "document" }
): Promise<SendWhatsAppResponse> {
  try {
    if (!(await wantsNotification(userId, "whatsapp"))) {
      return { success: false, error: "This user has turned off WhatsApp alerts." };
    }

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
    console.warn(`[Numa] Failed to look up user ${userId} for WhatsApp:`, err);
    return {
      success: false,
      error: err.message,
    };
  }
}

/** Verifies the HMAC signature Numa sends with each webhook. */
export function verifyNumaWebhook(
  rawBody: string,
  timestamp: string | null,
  signature: string | null
): boolean {
  const secret = process.env.NUMA_WEBHOOK_SECRET?.trim();
  if (!secret || !timestamp || !signature) return false;

  // Reject replays older than 5 minutes. Accepts seconds, milliseconds or ISO timestamps.
  const numeric = Number(timestamp);
  const sentAtMs = Number.isFinite(numeric)
    ? numeric > 1e12 ? numeric : numeric * 1000
    : Date.parse(timestamp);
  if (!Number.isFinite(sentAtMs) || Math.abs(Date.now() - sentAtMs) > 5 * 60 * 1000) return false;

  const expected = Buffer.from(
    "sha256=" + crypto.createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex")
  );
  const given = Buffer.from(signature);
  return given.length === expected.length && crypto.timingSafeEqual(given, expected);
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

