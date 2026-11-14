import { NextResponse } from "next/server";
import { sendEmail, isDelivrieConfigured } from "@/lib/delivrie";

export async function POST(req: Request) {
  try {
    const { to, subject, html, text, from, tags } = await req.json();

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
      from,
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

