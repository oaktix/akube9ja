import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/apiAuth";
import { sendEmail as deliverEmail } from "@/lib/delivrie";
import { broadcastPushNotification, getAllSubscriptions, sendPushToUser } from "@/lib/pushServer";

export async function POST(request: Request) {
  try {
    const auth = await requireAdmin();
    if (auth.response) return auth.response;

    const body = await request.json();
    const {
      title,
      body: content,
      url: rawUrl,
      target = "all",
      targetUserEmail,
      targetUserId,
      sendEmail = false,
      sendPush = true,
    } = body;

    // Only links inside this app
    const url = typeof rawUrl === "string" && /^\/(?![\/\\])/.test(rawUrl) ? rawUrl : "/dashboard";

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

    let pushResult = { total: 0, sent: 0, failed: 0 };
    if (!sendPush) {
      // Email only
    } else if (target === "user" && targetUserId) {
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
        const email = await deliverEmail({
          to: resolvedEmail,
          subject: title || "Akube9ja Update",
          text: content || "You have a new administrative update on Akube9ja.",
        });
        emailSent = email.success && !email.mocked;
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
