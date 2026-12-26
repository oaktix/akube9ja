/**
 * Formats a phone number to E.164. Safe to import from browser code.
 * "09075524434", "2349075524434" and "+2349075524434" all become "+2349075524434".
 */
export function formatPhoneToE164(phone: string, defaultCountryCode = "234"): string | null {
  if (!phone || typeof phone !== "string") return null;

  const hasPlus = phone.trim().startsWith("+");
  let digits = phone.replace(/\D/g, "");

  // "+234 0801..." is a common typo: drop the local leading zero
  if (digits.startsWith(`${defaultCountryCode}0`) && digits.length === 14) {
    digits = `${defaultCountryCode}${digits.slice(4)}`;
  }

  if (hasPlus) return digits.length >= 8 && digits.length <= 15 ? `+${digits}` : null;
  if (digits.startsWith("0") && digits.length === 11) return `+${defaultCountryCode}${digits.slice(1)}`;
  if (digits.startsWith(defaultCountryCode) && digits.length === 13) return `+${digits}`;
  if (digits.length === 10 && !digits.startsWith("0")) return `+${defaultCountryCode}${digits}`;
  return null;
}

/** True for Nigerian mobile numbers in any of the accepted input formats. */
export function isNigerianMobile(phone: string): boolean {
  return /^\+234[789]\d{9}$/.test(formatPhoneToE164(phone) || "");
}
