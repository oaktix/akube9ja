/**
 * Delivrie Transactional Email Client for Akube9ja
 * Official Documentation: https://delivrie.io/docs
 *
 * Handles transactional emails (email verification, OTP handshake, escrow notices).
 * Automatically switches to mock mode when DELIVRIE_API_KEY is not configured.
 */

import { wantsNotification } from "@/lib/notificationPrefs";

const DELIVRIE_API_BASE = "https://delivrie.io/api";

export interface DelivrieTag {
  name: string;
  value: string;
}

export interface SendEmailOptions {
  to: string | string[];
  subject: string;
  html?: string;
  text?: string;
  from?: string;
  replyTo?: string;
  tags?: DelivrieTag[];
  /** Set for alerts: skips the email if this user has turned email alerts off. */
  alertUserId?: string;
}

export interface SendEmailResponse {
  success: boolean;
  id?: string;
  error?: string;
  mocked?: boolean;
}

/**
 * Checks if live Delivrie API credentials are configured.
 */
export function isDelivrieConfigured(): boolean {
  const key = process.env.DELIVRIE_API_KEY;
  return typeof key === "string" && key.trim().startsWith("dlv_");
}

/**
 * Sends an email via the Delivrie REST API (POST https://delivrie.io/api/emails).
 * If no key is configured, mocks the delivery with development logging.
 */
export async function sendEmail(options: SendEmailOptions): Promise<SendEmailResponse> {
  if (options.alertUserId && !(await wantsNotification(options.alertUserId, "email"))) {
    return { success: false, error: "This user has turned off email alerts." };
  }

  const apiKey = process.env.DELIVRIE_API_KEY;
  const defaultFrom = process.env.DELIVRIE_FROM_EMAIL || "Akube9ja <notifications@mail.akube9ja.com>";
  const from = options.from || defaultFrom;
  const recipients = Array.isArray(options.to) ? options.to : [options.to];

  // ─── MOCK MODE (When keys are not yet provided) ───────────────────────────
  if (!isDelivrieConfigured()) {
    console.log("------------------------------------------------------------");
    console.log("📨 [DELIVRIE EMAIL CLIENT - MOCK MODE]");
    console.log(`From:    ${from}`);
    console.log(`To:      ${recipients.join(", ")}`);
    console.log(`Subject: ${options.subject}`);
    if (options.text) {
      console.log(`Text:    ${options.text.slice(0, 150)}...`);
    }
    console.log("Status:  Mock delivered (Supply DELIVRIE_API_KEY in .env.local for live dispatch)");
    console.log("------------------------------------------------------------");

    return {
      success: true,
      id: `mock_dlv_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
      mocked: true,
    };
  }

  // ─── LIVE DISPATCH VIA DELIVRIE API ──────────────────────────────────────
  try {
    const payload: Record<string, any> = {
      from,
      to: options.to,
      subject: options.subject,
    };

    if (options.html) payload.html = options.html;
    if (options.text) payload.text = options.text;
    if (options.replyTo) payload.reply_to = options.replyTo;
    if (options.tags && options.tags.length > 0) payload.tags = options.tags;

    const response = await fetch(`${DELIVRIE_API_BASE}/emails`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey!.trim()}`,
      },
      body: JSON.stringify(payload),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("Delivrie API error:", data);
      return {
        success: false,
        error: data.message || data.error || `HTTP ${response.status}`,
      };
    }

    return {
      success: true,
      id: data.id,
      mocked: false,
    };
  } catch (err: any) {
    console.error("Delivrie dispatch exception:", err);
    return {
      success: false,
      error: err.message || "Network error dispatching email",
    };
  }
}

// ============================================================================
// BRANDED TRANSACTIONAL EMAIL TEMPLATES
// ============================================================================

const EMAIL_SHELL = (title: string, bodyContent: string) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f7f6f4; margin: 0; padding: 24px; color: #1c1917; }
    .container { max-width: 560px; margin: 0 auto; background: #ffffff; border-radius: 24px; overflow: hidden; border: 1px solid #e7e5e4; box-shadow: 0 4px 16px rgba(0,0,0,0.04); }
    .header { background: #15803d; padding: 28px 32px; text-align: left; }
    .logo-text { font-size: 22px; font-weight: 900; color: #ffffff; letter-spacing: -0.5px; text-decoration: none; }
    .logo-badge { color: #86efac; }
    .content { padding: 36px 32px; }
    .code-box { background: #f5f5f4; border: 2px dashed #15803d; border-radius: 16px; padding: 18px; text-align: center; margin: 24px 0; }
    .code { font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace; font-size: 36px; font-weight: 900; letter-spacing: 8px; color: #15803d; }
    .footer { padding: 24px 32px; background: #fafaf9; border-top: 1px solid #f5f5f4; font-size: 11px; color: #78716c; line-height: 1.6; }
    .button { display: inline-block; background: #15803d; color: #ffffff !important; font-weight: 700; font-size: 13px; padding: 12px 24px; border-radius: 12px; text-decoration: none; margin-top: 16px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="logo-text">Akube<span class="logo-badge">9ja</span></div>
    </div>
    <div class="content">
      ${bodyContent}
    </div>
    <div class="footer">
      <p style="margin: 0 0 8px 0;"><strong>Akube9ja Escrow Marketplace</strong> • Nigeria's Verified Home for Pre-loved & Fairly Used Items.</p>
      <p style="margin: 0;">Protected by mandatory NIN/BVN verification and physical 2-factor inspection handshakes.</p>
    </div>
  </div>
</body>
</html>
`;

/**
 * Sends a 6-digit email confirmation code for signup / onboarding.
 */
export async function sendVerificationOtpEmail(to: string, name: string, otpCode: string) {
  const html = EMAIL_SHELL(
    "Verify your Akube9ja account",
    `
    <h1 style="font-size: 20px; font-weight: 900; margin: 0 0 12px 0; color: #1c1917;">Confirm Your Email Address</h1>
    <p style="font-size: 13px; line-height: 1.6; color: #57534e; margin: 0 0 16px 0;">
      Hello <strong>${name || "there"}</strong>, thank you for joining Akube9ja. Use the 6-digit verification code below to verify your email and continue your setup.
    </p>

    <div class="code-box">
      <div style="font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px; color: #78716c; margin-bottom: 6px;">Single-Use Verification Code</div>
      <div class="code">${otpCode}</div>
    </div>

    <p style="font-size: 12px; color: #78716c; line-height: 1.6; margin: 0;">
      This code is valid for <strong>10 minutes</strong>. If you did not create an account on Akube9ja, please disregard this email.
    </p>
    `
  );

  const text = `Hello ${name || "there"},\n\nYour Akube9ja verification code is: ${otpCode}\n\nThis code is valid for 10 minutes. If you did not request this, please disregard.\n\nAkube9ja Team`;

  return sendEmail({
    to,
    subject: `${otpCode} is your Akube9ja verification code`,
    html,
    text,
    tags: [{ name: "type", value: "email_verification" }],
  });
}

/**
 * Sends an email notification when payment is secured in escrow.
 */
export async function sendEscrowDepositConfirmedEmail(params: {
  to: string;
  recipientName: string;
  itemTitle: string;
  amountNaira: string;
  isBuyer: boolean;
  handshakeUrl: string;
}) {
  const { to, recipientName, itemTitle, amountNaira, isBuyer, handshakeUrl } = params;

  const body = isBuyer
    ? `
      <h1 style="font-size: 20px; font-weight: 900; margin: 0 0 12px 0; color: #1c1917;">Escrow Hold Confirmed</h1>
      <p style="font-size: 13px; line-height: 1.6; color: #57534e; margin: 0 0 16px 0;">
        Hello <strong>${recipientName}</strong>, your deposit of <strong>${amountNaira}</strong> for <strong>${itemTitle}</strong> has been received and locked in secure escrow.
      </p>
      <p style="font-size: 13px; line-height: 1.6; color: #57534e; margin: 0 0 16px 0;">
        The seller has been notified to meet for physical inspection. Your single-use 6-digit collection OTP has been issued in your terminal. <strong>Do NOT read this code to the seller until you have physically held and inspected the item.</strong>
      </p>
      <a href="${handshakeUrl}" class="button">Open Collection Terminal</a>
    `
    : `
      <h1 style="font-size: 20px; font-weight: 900; margin: 0 0 12px 0; color: #1c1917;">Buyer Funds Secured in Escrow!</h1>
      <p style="font-size: 13px; line-height: 1.6; color: #57534e; margin: 0 0 16px 0;">
        Hello <strong>${recipientName}</strong>, the buyer has funded <strong>${amountNaira}</strong> for <strong>${itemTitle}</strong> into Akube9ja escrow.
      </p>
      <p style="font-size: 13px; line-height: 1.6; color: #57534e; margin: 0 0 16px 0;">
        You can now safely arrange physical handover. Once the buyer inspects and approves the item, ask them for their 6-digit OTP and enter it in your terminal to instantly release your payout to your wallet.
      </p>
      <a href="${handshakeUrl}" class="button">View Order & Handover Terminal</a>
    `;

  return sendEmail({
    to,
    subject: `[Payment Secured] ${amountNaira} in escrow for ${itemTitle}`,
    html: EMAIL_SHELL("Payment Secured in Escrow", body),
    text: `Payment of ${amountNaira} for ${itemTitle} is now held in escrow. View terminal: ${handshakeUrl}`,
    tags: [{ name: "type", value: "escrow_deposit" }],
  });
}

