import { NextResponse } from "next/server";
import { broadcastPushNotification, getAllSubscriptions } from "@/lib/pushServer";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { title, body: content, url, secret } = body;

    const configuredSecret = process.env.PUSH_NOTIFICATION_SECRET || "0e3e0992d28e56437662d385bbc4cec06ea9844ca6c90a0a34ea20ce134fd83b";

    // Validate secret authorization
    if (secret && secret !== configuredSecret) {
      return NextResponse.json({ error: "Unauthorized: Invalid push secret" }, { status: 401 });
    }

    const subscriptions = getAllSubscriptions();
    if (subscriptions.length === 0) {
      return NextResponse.json({
        success: true,
        message: "No active push subscriptions registered yet. Allow notifications in browser prompt to register.",
        dispatched: 0,
      });
    }

    const result = await broadcastPushNotification({
      title: title || "Akube9ja Transaction Update",
      body: content || "You have a new action required on your pre-loved offer.",
      url: url || "/dashboard",
    });

    return NextResponse.json({ success: true, result });
  } catch (err: any) {
    console.error("Error sending push notification:", err);
    return NextResponse.json({ error: err?.message || "Failed to send notification" }, { status: 500 });
  }
}

