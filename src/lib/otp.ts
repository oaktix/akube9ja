import crypto from "crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { keyedHash, safeEqual } from "@/lib/secureTokens";

const TTL_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const RESEND_COOLDOWN_MS = 25 * 1000;
const MAX_PER_HOUR = 6;

/**
 * What a code may be used for. A code issued to verify a phone for one user cannot be
 * used by another user, or to reset a password.
 */
export type OtpPurpose = { type: "verify_phone"; userId: string } | { type: "reset_password" };

const hashCode = (phone: string, purpose: OtpPurpose, code: string) =>
  keyedHash(
    "otp",
    `${purpose.type}:${purpose.type === "verify_phone" ? purpose.userId : ""}:${phone}:${code}`
  );

export type OtpFailure = { ok: false; status: number; error: string };

/** Returns an error if this phone has requested codes too often. */
export async function checkOtpRateLimit(phone: string): Promise<OtpFailure | null> {
  const { data, error } = await createAdminClient()
    .from("phone_verifications")
    .select("created_at")
    .eq("phone", phone)
    .gte("created_at", new Date(Date.now() - 60 * 60 * 1000).toISOString())
    .order("created_at", { ascending: false });

  if (error) throw new Error(`OTP lookup failed: ${error.message}`);

  const recent = data || [];
  if (recent[0] && Date.now() - new Date(recent[0].created_at).getTime() < RESEND_COOLDOWN_MS) {
    return { ok: false, status: 429, error: "Please wait a few seconds before requesting another code." };
  }
  if (recent.length >= MAX_PER_HOUR) {
    return { ok: false, status: 429, error: "Too many codes requested. Please try again in an hour." };
  }
  return null;
}

/** Creates and stores a code (hashed), and invalidates earlier unused ones for the phone. */
export async function issueOtp(phone: string, purpose: OtpPurpose): Promise<string> {
  const supabase = createAdminClient();
  const code = crypto.randomInt(100000, 1000000).toString();

  await supabase
    .from("phone_verifications")
    .update({ verified: true })
    .eq("phone", phone)
    .eq("verified", false);

  const { error } = await supabase.from("phone_verifications").insert({
    phone,
    code: hashCode(phone, purpose, code),
    expires_at: new Date(Date.now() + TTL_MS).toISOString(),
    verified: false,
    attempts: 0,
  });
  if (error) throw new Error(`Could not store verification code: ${error.message}`);
  return code;
}

/** Checks a code and marks it used. Each code can succeed only once. */
export async function consumeOtp(
  phone: string,
  purpose: OtpPurpose,
  code: string
): Promise<{ ok: true } | OtpFailure> {
  const supabase = createAdminClient();
  const expired: OtpFailure = {
    ok: false,
    status: 400,
    error: "Invalid or expired verification code. Request a new one.",
  };

  const { data: record, error } = await supabase
    .from("phone_verifications")
    .select("id, code, attempts")
    .eq("phone", phone)
    .eq("verified", false)
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw new Error(`OTP lookup failed: ${error.message}`);
  if (!record || record.attempts >= MAX_ATTEMPTS) return expired;

  const matches = safeEqual(record.code, hashCode(phone, purpose, code));

  // Conditional on the attempt count we read, so parallel guesses cannot exceed the limit
  const { data: claimed, error: claimErr } = await supabase
    .from("phone_verifications")
    .update({ attempts: record.attempts + 1, verified: matches })
    .eq("id", record.id)
    .eq("attempts", record.attempts)
    .eq("verified", false)
    .select("id");

  if (claimErr) throw new Error(`OTP update failed: ${claimErr.message}`);
  if (!claimed?.length) return expired;
  if (!matches) return { ok: false, status: 400, error: "Incorrect verification code. Please try again." };
  return { ok: true };
}
