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
    if (process.env.NODE_ENV === "production") {
      return { success: false, verified: false, error: "Identity verification is not configured." };
    }
    console.log("[Zeeh mock] ZEEH_SECRET_KEY is not set; approving a test identity.");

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
    if (process.env.NODE_ENV === "production") {
      return { success: false, verified: false, error: "Identity verification is not configured." };
    }
    console.log("[Zeeh mock] ZEEH_SECRET_KEY is not set; approving a test identity.");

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
    if (process.env.NODE_ENV === "production") {
      return { success: false, verified: false, error: "Identity verification is not configured." };
    }
    console.log("[Zeeh mock] ZEEH_SECRET_KEY is not set; approving a test identity.");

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
 * Compares a submitted name with the official record, in any word order.
 * Every submitted word must appear in the record, including the surname and at least
 * one given name. Middle names may be omitted.
 */
export function namesMatch(
  submittedName: string,
  firstName?: string,
  lastName?: string,
  middleName?: string
): boolean {
  const words = (value?: string) =>
    (value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f'’.]/g, "")
      .toLowerCase()
      .split(/[\s-]+/)
      .filter(Boolean);

  const submitted = words(submittedName);
  const surname = words(lastName);
  const given = [...words(firstName), ...words(middleName)];
  if (submitted.length < 2 || !surname.length || !given.length) return false;

  return (
    submitted.every((word) => surname.includes(word) || given.includes(word)) &&
    submitted.some((word) => surname.includes(word)) &&
    submitted.some((word) => given.includes(word))
  );
}
