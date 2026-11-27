import { NextRequest, NextResponse } from "next/server";
import { verifyNin, isZeehConfigured } from "@/lib/zeeh";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { nin } = body;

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

    if (!result.success || !result.verified) {
      return NextResponse.json(
        { success: false, error: result.error || "NIN verification failed." },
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
    console.error("POST /api/kyc/verify-nin error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Internal server error" },
      { status: 500 }
    );
  }
}
