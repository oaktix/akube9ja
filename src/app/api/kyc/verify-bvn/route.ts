import { NextRequest, NextResponse } from "next/server";
import { verifyBvn, verifyBvnBasicIgree, isZeehConfigured } from "@/lib/zeeh";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { bvn, dateOfBirth } = body;

    if (!bvn || typeof bvn !== "string") {
      return NextResponse.json(
        { success: false, error: "BVN is required." },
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

    // Use BVN Basic IGREE (with DOB) when dateOfBirth is provided, otherwise simple BVN lookup
    let result;
    if (dateOfBirth) {
      result = await verifyBvnBasicIgree(bvn.trim(), dateOfBirth.trim());
    } else {
      result = await verifyBvn(bvn.trim());
    }

    if (!result.success || !result.verified) {
      return NextResponse.json(
        { success: false, error: result.error || "BVN verification failed." },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      verified: true,
      mocked: isZeehConfigured() ? false : true,
      data: result.data,
    });
  } catch (err: any) {
    console.error("POST /api/kyc/verify-bvn error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Internal server error" },
      { status: 500 }
    );
  }
}
