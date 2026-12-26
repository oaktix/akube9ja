import { NextResponse } from "next/server";
import { requireUser } from "@/lib/apiAuth";
import { analyzeImageForWatermarks } from "@/lib/openrouter";

export async function POST(request: Request) {
  try {
    const auth = await requireUser();
    if (auth.response) return auth.response;

    const body = await request.json();
    const { image } = body;

    if (!image) {
      return NextResponse.json({
        allowed: false,
        watermarkDetected: false,
        reason: "No image payload provided.",
        cta: "Please upload a valid image file.",
      }, { status: 400 });
    }

    const result = await analyzeImageForWatermarks(image);
    return NextResponse.json(result);
  } catch (err: any) {
    console.error("Error in AI image moderation route:", err);
    return NextResponse.json({
      allowed: true,
      watermarkDetected: false,
      reason: "The automatic photo check is unavailable right now.",
      cta: "",
    });
  }
}

