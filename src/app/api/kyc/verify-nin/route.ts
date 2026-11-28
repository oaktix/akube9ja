import { NextRequest, NextResponse } from "next/server";
import { verifyNin, namesMatch, isZeehConfigured } from "@/lib/zeeh";

function formatNamePart(part: unknown): string {
  if (typeof part !== "string") return "";
  return part
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { nin, name, pullFromRecord } = body;

    if (!nin || typeof nin !== "string") {
      return NextResponse.json(
        { success: false, error: "NIN is required." },
        { status: 400 }
      );
    }

    // Validate NIN format: exactly 11 digits
    if (!/^\d{11}$/.test(nin.trim())) {
      return NextResponse.json(
        { success: false, error: "NIN must be exactly 11 digits." },
        { status: 400 }
      );
    }

    const result = await verifyNin(nin.trim());

    if (!result.success || !result.verified || !result.data) {
      return NextResponse.json(
        { success: false, error: result.error || "NIN verification failed." },
        { status: 400 }
      );
    }

    const data = result.data as any;

    const firstName = formatNamePart(data.firstName ?? data.firstname ?? data.first_name);
    const middleName = formatNamePart(data.middleName ?? data.middlename ?? data.middle_name);
    const lastName = formatNamePart(data.lastName ?? data.lastname ?? data.last_name ?? data.surname);
    const dateOfBirth = String(
      data.dateOfBirth ?? data.date_of_birth ?? data.birthdate ?? data.dob ?? ""
    ).trim();

    const fullName = [firstName, middleName, lastName].filter(Boolean).join(" ").trim();

    // Only enforce strict name matching when caller explicitly provides a name
    // and is NOT using record-pull mode (e.g. onboarding pre-filled legal name check)
    if (!pullFromRecord && name && typeof name === "string" && name.trim()) {
      const nameMatches = namesMatch(
        name.trim(),
        firstName || data.firstName,
        lastName || data.lastName,
        middleName || data.middleName
      );

      if (!nameMatches) {
        return NextResponse.json(
          {
            success: false,
            error:
              "The name on your NIN record does not match the name you provided. Please ensure your full name matches your NIN record exactly.",
          },
          { status: 400 }
        );
      }
    }

    return NextResponse.json({
      success: true,
      verified: true,
      mocked: isZeehConfigured() ? false : true,
      data: {
        firstName,
        middleName,
        lastName,
        fullName,
        dateOfBirth,
        telephoneNo: data.telephoneNo ?? data.telephone ?? data.phoneNumber ?? "",
        gender: data.gender ?? "",
      },
    });
  } catch (err: any) {
    console.error("POST /api/kyc/verify-nin error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Internal server error" },
      { status: 500 }
    );
  }
}
