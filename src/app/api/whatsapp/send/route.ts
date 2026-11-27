import { NextRequest, NextResponse } from "next/server";
import { isRimbraConfigured, sendWhatsAppMessage, sendWhatsAppToUser } from "@/lib/rimbra";

/**
 * GET /api/whatsapp/send
 * Returns service status and whether live Rimbra credentials are configured.
 */
export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "Rimbra WhatsApp API",
    isConfigured: isRimbraConfigured(),
    mockMode: !isRimbraConfigured(),
  });
}

/**
 * POST /api/whatsapp/send
 * Dispatches a WhatsApp notification to a phone number or Supabase user ID.
 *
 * Body:
 * {
 *   to?: string;        // E.164 phone number, e.g. "+2348012345678" or "08012345678"
 *   userId?: string;    // Supabase user ID (resolves phone from profiles)
 *   text: string;       // WhatsApp message body
 *   mediaUrl?: string;  // Optional media URL
 *   mediaType?: "image" | "video" | "audio" | "document";
 * }
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { to, userId, text, mediaUrl, mediaType } = body;

    if (!text || typeof text !== "string" || !text.trim()) {
      return NextResponse.json(
        { success: false, error: "Missing required 'text' field." },
        { status: 400 }
      );
    }

    if (!to && !userId) {
      return NextResponse.json(
        { success: false, error: "Either 'to' (phone number) or 'userId' must be specified." },
        { status: 400 }
      );
    }

    let result;
    if (userId) {
      result = await sendWhatsAppToUser(userId, text.trim(), {
        mediaUrl,
        mediaType,
      });
    } else {
      result = await sendWhatsAppMessage({
        to: to.trim(),
        text: text.trim(),
        mediaUrl,
        mediaType,
      });
    }

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error, result },
        { status: 422 }
      );
    }

    return NextResponse.json({
      success: true,
      result,
    });
  } catch (err: any) {
    console.error("[POST /api/whatsapp/send] Error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Internal server error" },
      { status: 500 }
    );
  }
}
