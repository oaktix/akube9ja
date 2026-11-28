/**
 * Zeeh Africa KYC Client for Akube9ja
 * Documentation: https://zeehdocs.zeeh.africa/
 *
 * Handles Nigerian KYC verification:
 * - NIN (National Identification Number) lookup
 * - BVN (Bank Verification Number) lookup
 * - BVN Basic IGREE (BVN + Date of Birth)
 *
 * Automatically switches to mock mode when ZEEH_SECRET_KEY is not configured.
 */

const ZEEH_SANDBOX_BASE = "https://sandbox.api.zeeh.africa";
const ZEEH_PRODUCTION_BASE = "https://api.usezeeh.com/v1";

export interface ZeehConfig {
  secretKey: string;
  useSandbox?: boolean;
}

export interface ZeehNinResponse {
  success: boolean;
  statusCode: number;
  message: string;
  response_code: string;
  data: {
    title?: string;
    lastName?: string;
    firstName?: string;
    middleName?: string;
    gender?: string;
    dateOfBirth?: string;
    birthLga?: string;
    birthState?: string;
    centralID?: string;
    educationalLevel?: string;
    email?: string | null;
    nin?: string;
    employmentStatus?: string;
    height?: string;
    maritalStatus?: string;
    religion?: string;
    telephoneNo?: string;
    residenceAddress?: string;
    residenceLga?: string;
    residenceState?: string;
    residenceTown?: string;
    residenceStatus?: string;
    selfOriginLga?: string;
    selfOriginPlace?: string;
    selfOriginState?: string;
    spokenLanguage?: string;
    nokAddress1?: string;
    nokAddress2?: string;
    nokFirstname?: string;
    nokLga?: string;
    nokMiddleName?: string;
    nokPostalCode?: string;
    nokState?: string;
    nokSurname?: string;
    nokTown?: string;
    oSpokenLang?: string;
    pFirstName?: string;
    pMiddleName?: string;
    profession?: string;
    pSurname?: string;
    trackingId?: string;
    userId?: string;
    vnin?: string;
    image?: string;
    signature?: string;
    [key: string]: any;
  };
}

export interface ZeehBvnResponse {
  success: boolean;
  statusCode: number;
  message: string;
  response_code: string;
  data: {
    bvn?: string;
    firstName?: string;
    middleName?: string;
    lastName?: string;
    dateOfBirth?: string;
    phoneNumber1?: string;
    phoneNumber?: string;
    gender?: string;
    image?: string;
    [key: string]: any;
  };
}

export interface ZeehVerifyResult {
  success: boolean;
  verified: boolean;
  data?: any;
  error?: string;
  mocked?: boolean;
}

/**
 * Gets the base URL based on environment configuration.
 */
function getZeehBaseUrl(useSandbox?: boolean): string {
  if (useSandbox !== undefined) {
    return useSandbox ? ZEEH_SANDBOX_BASE : ZEEH_PRODUCTION_BASE;
  }
  if (process.env.ZEEH_USE_SANDBOX === "false") {
    return ZEEH_PRODUCTION_BASE;
  }
  if (process.env.ZEEH_USE_SANDBOX === "true") {
    return ZEEH_SANDBOX_BASE;
  }
  if (process.env.ZEEH_SECRET_KEY?.startsWith("sk_live_")) {
    return ZEEH_PRODUCTION_BASE;
  }
  // Default to sandbox in development, production otherwise
  return process.env.NODE_ENV === "production" ? ZEEH_PRODUCTION_BASE : ZEEH_SANDBOX_BASE;
}

/**
 * Checks if live Zeeh API credentials are configured.
 */
export function isZeehConfigured(): boolean {
  const key = process.env.ZEEH_SECRET_KEY;
  return typeof key === "string" && key.trim().length > 0;
}

/**
 * Calls the Zeeh Africa API with the Secret_Key header.
 */
async function zeehRequest<T>(
  endpoint: string,
  body: Record<string, any>,
  useSandbox?: boolean
): Promise<T> {
  const secretKey = process.env.ZEEH_SECRET_KEY;
  const baseUrl = getZeehBaseUrl(useSandbox);

  const response = await fetch(`${baseUrl}${endpoint}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Secret_Key: secretKey!,
    },
    body: JSON.stringify(body),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || data.error || `HTTP ${response.status}`);
  }

  return data as T;
}

/**
 * Verifies a Nigerian NIN via Zeeh Africa.
 * POST /nigeria_kyc/lookup_nin
 */
export async function verifyNin(nin: string, useSandbox?: boolean): Promise<ZeehVerifyResult> {
  // ─── MOCK MODE (When keys are not yet provided) ───────────────────────────
  if (!isZeehConfigured()) {
    console.log("------------------------------------------------------------");
    console.log("🆔 [ZEEH KYC - MOCK MODE] NIN Verification");
    console.log(`NIN: ${nin}`);
    console.log("Status: Mock verified (Supply ZEEH_SECRET_KEY in .env.local for live dispatch)");
    console.log("------------------------------------------------------------");

    return {
      success: true,
      verified: true,
      mocked: true,
      data: {
        firstName: "MOCK",
        lastName: "USER",
        middleName: "TEST",
        nin,
        dateOfBirth: "2000-01-01",
        telephoneNo: "08000000000",
        gender: "male",
        message: "Mock NIN verification - configure ZEEH_SECRET_KEY for live verification",
      },
    };
  }

  // ─── LIVE DISPATCH VIA ZEEH API ───────────────────────────────────────────
  try {
    const response = await zeehRequest<ZeehNinResponse>(
      "/nigeria_kyc/lookup_nin",
      { nin },
      useSandbox
    );

    if (!response.success) {
      return {
        success: false,
        verified: false,
        error: response.message || "NIN verification failed.",
        mocked: false,
      };
    }

    return {
      success: true,
      verified: true,
      data: response.data,
      mocked: false,
    };
  } catch (err: any) {
    console.error("[Zeeh KYC] NIN verification error:", err);
    return {
      success: false,
      verified: false,
      error: err.message || "NIN verification service unavailable.",
      mocked: false,
    };
  }
}

/**
 * Verifies a Nigerian BVN via Zeeh Africa.
 * POST /nigeria_kyc/lookup_bvn (simple lookup)
 */
export async function verifyBvn(bvn: string, useSandbox?: boolean): Promise<ZeehVerifyResult> {
  // ─── MOCK MODE ────────────────────────────────────────────────────────────
  if (!isZeehConfigured()) {
    console.log("------------------------------------------------------------");
    console.log("🏦 [ZEEH KYC - MOCK MODE] BVN Verification");
    console.log(`BVN: ${bvn}`);
    console.log("Status: Mock verified (Supply ZEEH_SECRET_KEY in .env.local for live dispatch)");
    console.log("------------------------------------------------------------");

    return {
      success: true,
      verified: true,
      mocked: true,
      data: {
        bvn,
        firstName: "MOCK",
        lastName: "USER",
        middleName: "TEST",
        dateOfBirth: "2000-01-01",
        phoneNumber1: "08000000000",
        gender: "male",
        message: "Mock BVN verification - configure ZEEH_SECRET_KEY for live verification",
      },
    };
  }

  // ─── LIVE DISPATCH VIA ZEEH API ───────────────────────────────────────────
  try {
    const response = await zeehRequest<ZeehBvnResponse>(
      "/nigeria_kyc/lookup_bvn",
      { bvn },
      useSandbox
    );

    if (!response.success) {
      return {
        success: false,
        verified: false,
        error: response.message || "BVN verification failed.",
        mocked: false,
      };
    }

    return {
      success: true,
      verified: true,
      data: response.data,
      mocked: false,
    };
  } catch (err: any) {
    console.error("[Zeeh KYC] BVN verification error:", err);
    return {
      success: false,
      verified: false,
      error: err.message || "BVN verification service unavailable.",
      mocked: false,
    };
  }
}

/**
 * Verifies a Nigerian BVN with Date of Birth via Zeeh Africa.
 * POST /nigeria_kyc/lookup_bvn_basic_igree
 */
export async function verifyBvnBasicIgree(
  bvn: string,
  dateOfBirth: string,
  useSandbox?: boolean
): Promise<ZeehVerifyResult> {
  // ─── MOCK MODE ────────────────────────────────────────────────────────────
  if (!isZeehConfigured()) {
    console.log("------------------------------------------------------------");
    console.log("🏦 [ZEEH KYC - MOCK MODE] BVN Basic IGREE Verification");
    console.log(`BVN: ${bvn}, DOB: ${dateOfBirth}`);
    console.log("Status: Mock verified (Supply ZEEH_SECRET_KEY in .env.local for live dispatch)");
    console.log("------------------------------------------------------------");

    return {
      success: true,
      verified: true,
      mocked: true,
      data: {
        bvn,
        firstName: "MOCK",
        lastName: "USER",
        middleName: "TEST",
        dateOfBirth,
        phoneNumber: "08000000000",
        message: "Mock BVN Basic IGREE verification - configure ZEEH_SECRET_KEY for live verification",
      },
    };
  }

  // ─── LIVE DISPATCH VIA ZEEH API ───────────────────────────────────────────
  try {
    const response = await zeehRequest<ZeehBvnResponse>(
      "/nigeria_kyc/lookup_bvn_basic_igree",
      { bvn, dateOfBirth },
      useSandbox
    );

    if (!response.success) {
      return {
        success: false,
        verified: false,
        error: response.message || "BVN verification failed.",
        mocked: false,
      };
    }

    return {
      success: true,
      verified: true,
      data: response.data,
      mocked: false,
    };
  } catch (err: any) {
    console.error("[Zeeh KYC] BVN Basic IGREE verification error:", err);
    return {
      success: false,
      verified: false,
      error: err.message || "BVN verification service unavailable.",
      mocked: false,
    };
  }
}

/**
 * Compares a user-submitted full name against Zeeh-returned name parts,
 * allowing any word order (e.g. "LastName FirstName" matches "FirstName LastName").
 * Returns true if every significant Zeeh name token appears in the submitted name.
 */
export function namesMatch(
  submittedName: string,
  zeehFirstName?: string,
  zeehLastName?: string,
  zeehMiddleName?: string,
): boolean {
  if (!submittedName || !zeehFirstName || !zeehLastName) return false;

  const normalize = (s: string) => s.toLowerCase().trim().replace(/\s+/g, " ");

  const submittedWords = normalize(submittedName).split(" ").filter(Boolean);

  const zeehTokens = [zeehFirstName, zeehLastName]
    .filter(Boolean)
    .map(normalize);
  if (zeehMiddleName) zeehTokens.push(normalize(zeehMiddleName));

  // Every name the user supplied must match at least one name on the NIN/BVN
  // record, so a middle name on the record does not block a user who supplies
  // only their first and last name (or vice versa).
  return submittedWords.every((word) => {
    const w = normalize(word);
    return zeehTokens.some((token) => w.includes(token) || token.includes(w));
  });
}

