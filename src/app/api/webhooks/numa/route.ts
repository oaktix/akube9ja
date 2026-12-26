import { NextRequest, NextResponse } from "next/server";
import { verifyNumaWebhook } from "@/lib/numa";

/** POST /api/webhooks/numa - delivery receipts, replies and sender status from Numa. */
export async function POST(request: NextRequest) {
  const rawBody = await request.text();

  if (!process.env.NUMA_WEBHOOK_SECRET) {
    console.error("[Numa Webhook] NUMA_WEBHOOK_SECRET is not set; rejecting request.");
    return NextResponse.json({ error: "Webhook not configured" }, { status: 503 });
  }

  const valid = verifyNumaWebhook(
    rawBody,
    request.headers.get("x-numa-timestamp"),
    request.headers.get("x-numa-signature")
  );
  if (!valid) {
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
  }

  let payload: any;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  // Phone numbers and message text are deliberately not logged
  const { event, event_id: eventId, data } = payload ?? {};
  const ref = { eventId, messageId: data?.message_id, senderId: data?.sender_id };

  switch (event) {
    case "message.failed":
      console.warn("[Numa Webhook] Message failed:", { ...ref, error: data?.error || data?.error_message });
      break;
    case "sender.disconnected":
      console.error("[Numa Webhook] WhatsApp sender disconnected. Re-scan the QR code in Numa.", ref);
      break;
    default:
      console.info(`[Numa Webhook] ${event}`, ref);
  }

  return NextResponse.json({ success: true });
}
