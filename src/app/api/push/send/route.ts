import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { broadcastPushNotification, getAllSubscriptions, sendPushToUser } from "@/lib/pushServer";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      title,
      body: content,
      url,
      target = "all",
      targetUserEmail,
      targetUserId,
      sendEmail = false,
      secret,
    } = body;

    const configuredSecret =
      process.env.PUSH_NOTIFICATION_SECRET ||
      "0e3e0992d28e56437662d385bbc4cec06ea9844ca6c90a0a34ea20ce134fd83b";

    if (secret && secret !== configuredSecret) {
      return NextResponse.json(
        { error: "Unauthorized: Invalid push secret" },
        { status: 401 }
      );
    }

    // Auto-resolve user email from userId when email not provided but sendEmail is requested
    let resolvedEmail = targetUserEmail;
    if (sendEmail && !resolvedEmail && targetUserId) {
      try {
        const supabase = createAdminClient();
        const { data: profile } = await supabase
          .from("profiles")
          .select("email")
          .eq("id", targetUserId)
          .maybeSingle();
        if (profile?.email) resolvedEmail = profile.email;
      } catch (err) {
        console.warn("Failed to resolve user email from userId:", err);
      }
    }

    let pushResult;
    if (target === "user" && targetUserId) {
      pushResult = await sendPushToUser(targetUserId, {
        title: title || "Akube9ja Platform Notification",
        body: content || "You have a new update from Akube9ja administration.",
        url: url || "/dashboard",
      });
    } else {
      pushResult = await broadcastPushNotification({
        title: title || "Akube9ja Platform Notification",
        body: content || "You have a new update from Akube9ja administration.",
        url: url || "/dashboard",
        filter: {
          target: target as "all" | "sellers" | "buyers" | "user",
          email: resolvedEmail,
          userId: targetUserId,
        },
      });
    }

    const subscriptions = await getAllSubscriptions();

    let emailSent = false;
    if (sendEmail && resolvedEmail) {
      try {
        await fetch(new URL("/api/email/send", request.url).toString(), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            to: resolvedEmail,
            subject: title || "Akube9ja Update",
            text: content || "You have a new administrative update on Akube9ja.",
          }),
        });
        emailSent = true;
      } catch (err) {
        console.warn("Email broadcast error:", err);
      }
    }

    return NextResponse.json({
      success: true,
      pushResult,
      emailSent,
      registeredSubscriptions: subscriptions.length,
    });
  } catch (err: any) {
    console.error("Error sending notification:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to send notification" },
      { status: 500 }
    );
  }
}
