import { NextRequest, NextResponse } from "next/server";
import { verifyNin, namesMatch, isZeehConfigured } from "@/lib/zeeh";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { nin, name } = body;

    if (!nin || typeof nin !== "string") {
      return NextResponse.json(
        { success: false, error: "NIN is required." },
        { status: 400 }
      );
    }

    if (!name || typeof name !== "string") {
      return NextResponse.json(
        { success: false, error: "Full name is required for identity matching." },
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

    // Match submitted name against Zeeh-returned name parts (any order allowed)
    const nameMatches = namesMatch(
      name.trim(),
      data.firstName,
      data.lastName,
      data.middleName,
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

    return NextResponse.json({
      success: true,
      verified: true,
      mocked: isZeehConfigured() ? false : true,
      data: {
        firstName: data.firstName,
        lastName: data.lastName,
        middleName: data.middleName,
        nin: data.nin,
        dateOfBirth: data.dateOfBirth,
        telephoneNo: data.telephoneNo,
        gender: data.gender,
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
