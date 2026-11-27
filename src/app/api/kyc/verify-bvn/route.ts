import { NextRequest, NextResponse } from "next/server";
import { verifyBvnBasicIgree, namesMatch, isZeehConfigured } from "@/lib/zeeh";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { bvn, name, dateOfBirth } = body;

    if (!bvn || typeof bvn !== "string") {
      return NextResponse.json(
        { success: false, error: "BVN is required." },
        { status: 400 }
      );
    }

    if (!name || typeof name !== "string") {
      return NextResponse.json(
        { success: false, error: "Full name is required for identity matching." },
        { status: 400 }
      );
    }

    if (!dateOfBirth || typeof dateOfBirth !== "string") {
      return NextResponse.json(
        { success: false, error: "Date of birth is required for BVN verification." },
        { status: 400 }
      );
    }

    // Validate BVN format: exactly 11 digits
    if (!/^\d{11}$/.test(bvn.trim())) {
      return NextResponse.json(
        { success: false, error: "BVN must be exactly 11 digits." },
        { status: 400 }
      );
    }

    // Use BVN Basic IGREE (with DOB) for stricter identity matching
    const result = await verifyBvnBasicIgree(bvn.trim(), dateOfBirth.trim());

    if (!result.success || !result.verified || !result.data) {
      return NextResponse.json(
        { success: false, error: result.error || "BVN verification failed." },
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
            "The name on your BVN record does not match the name you provided. Please ensure your full name matches your BVN record exactly.",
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
        bvn: data.bvn,
        dateOfBirth: data.dateOfBirth,
        phoneNumber: data.phoneNumber || data.phoneNumber1,
      },
    });
  } catch (err: any) {
    console.error("POST /api/kyc/verify-bvn error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Internal server error" },
      { status: 500 }
    );
  }
}
