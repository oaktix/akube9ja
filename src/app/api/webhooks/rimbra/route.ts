import { NextRequest, NextResponse } from "next/server";
import { verifyRimbraWebhook } from "@/lib/rimbra";

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();

    // Extract headers for HMAC verification
    const headers: Record<string, string | undefined> = {
      "x-rimbra-event": request.headers.get("x-rimbra-event") || undefined,
      "x-rimbra-timestamp": request.headers.get("x-rimbra-timestamp") || undefined,
      "x-rimbra-signature": request.headers.get("x-rimbra-signature") || undefined,
    };

    // Verify cryptographic signature if secret is configured
    const isValid = verifyRimbraWebhook(rawBody, headers);
    if (!isValid) {
      console.warn("[Rimbra Webhook] Signature verification failed!");
      return NextResponse.json(
        { error: "Invalid Rimbra webhook signature" },
        { status: 401 }
      );
    }

    let payload: any = {};
    try {
      payload = JSON.parse(rawBody);
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
    }

    const event = headers["x-rimbra-event"] || payload.event;
    const { created_at, data } = payload;

    console.info(`[Rimbra Webhook] Received event: ${event}`, {
      timestamp: created_at,
      dataSnippet: data ? JSON.stringify(data).slice(0, 160) : null,
    });

    // ─── EVENT HANDLING ──────────────────────────────────────────────────────
    switch (event) {
      case "message.received": {
        // Someone replied or texted the WhatsApp number
        const fromPhone = data?.from;
        const incomingText = data?.content?.text || "";
        console.info(`[Rimbra WhatsApp] Inbound message from ${fromPhone}: "${incomingText}"`);

        // Check if user replied STOP / UNSUBSCRIBE
        if (/^(stop|unsubscribe)$/i.test(incomingText.trim())) {
          console.info(`[Rimbra WhatsApp] Contact ${fromPhone} requested opt-out.`);
        }
        break;
      }

      case "message.sent": {
        // WhatsApp message was delivered to WhatsApp network
        console.info(`[Rimbra WhatsApp] Message ${data?.id} successfully sent.`);
        break;
      }

      case "message.failed": {
        // Delivery failed
        console.warn(`[Rimbra WhatsApp] Message ${data?.id} failed to deliver. Reason:`, data?.error || "Unknown");
        break;
      }

      case "number.connected": {
        console.info(`[Rimbra WhatsApp] WhatsApp number ${data?.phone} finished linking.`);
        break;
      }

      case "number.disconnected": {
        console.warn(`[Rimbra WhatsApp] WhatsApp number ${data?.phone} was disconnected!`);
        break;
      }

      default: {
        console.info(`[Rimbra Webhook] Unhandled event: ${event}`);
      }
    }

    // Always respond immediately with 200 OK within 10 seconds per Rimbra spec
    return NextResponse.json({ success: true, event });
  } catch (err: any) {
    console.error("[Rimbra Webhook] Error processing webhook:", err);
    return NextResponse.json(
      { error: err?.message || "Internal server error" },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({
    status: "online",
    service: "Akube9ja Rimbra WhatsApp Webhook",
    timestamp: new Date().toISOString(),
  });
}
