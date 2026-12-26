import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/apiAuth";
import { sendEmail, isDelivrieConfigured } from "@/lib/delivrie";

export async function POST(req: Request) {
  try {
    const auth = await requireAdmin();
    if (auth.response) return auth.response;

    const { to, subject, html, text, tags } = await req.json();

    if (!to || !subject) {
      return NextResponse.json(
        { success: false, error: "Recipient 'to' and 'subject' are required" },
        { status: 400 }
      );
    }

    const result = await sendEmail({
      to,
      subject,
      html,
      text,
      tags,
    });

    return NextResponse.json({
      success: result.success,
      id: result.id,
      mocked: result.mocked ?? !isDelivrieConfigured(),
      error: result.error,
    });
  } catch (err: any) {
    console.error("Delivrie send route exception:", err);
    return NextResponse.json(
      { success: false, error: err.message || "Failed to process email" },
      { status: 500 }
    );
  }
}

