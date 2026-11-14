import { NextResponse } from "next/server";
import { sendVerificationOtpEmail, isDelivrieConfigured } from "@/lib/delivrie";

export async function POST(req: Request) {
  try {
    const { email, name } = await req.json();

    if (!email || typeof email !== "string") {
      return NextResponse.json(
        { success: false, error: "Valid email is required" },
        { status: 400 }
      );
    }

    // Generate a secure 6-digit code
    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();

    const result = await sendVerificationOtpEmail(
      email.trim(),
      name?.trim() || "Akube9ja Member",
      otpCode
    );

    return NextResponse.json({
      success: result.success,
      id: result.id,
      mocked: !isDelivrieConfigured(),
      // In mock mode without live keys, provide the code so the user can easily test the UI
      mockCode: !isDelivrieConfigured() ? otpCode : undefined,
      error: result.error,
    });
  } catch (err: any) {
    console.error("Verification email dispatch failed:", err);
    return NextResponse.json(
      { success: false, error: err.message || "Failed to dispatch email" },
      { status: 500 }
    );
  }
}

