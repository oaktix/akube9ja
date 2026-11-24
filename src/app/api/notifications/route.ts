import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendEmail } from "@/lib/delivrie";
import {
  broadcastPushNotification,
  getSubscriptionByUserId,
  sendPushToSubscription,
} from "@/lib/pushServer";

export async function GET(request: NextRequest) {
  try {
    const supabase = createAdminClient();
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");

    if (!userId) {
      return NextResponse.json(
        { success: false, error: "userId is required" },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("notifications")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) throw error;

    return NextResponse.json({
      success: true,
      notifications: (data || []).map((n: any) => ({
        id: n.id,
        userId: n.user_id,
        type: n.type,
        title: n.title,
        body: n.body,
        data: n.data || {},
        read: n.read ?? false,
        createdAt: n.created_at,
      })),
    });
  } catch (err: any) {
    console.error("GET /api/notifications error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to fetch notifications" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const payload = await request.json();
    const { userId, type, title, body, data } = payload;

    if (!userId || !type || !title || !body) {
      return NextResponse.json(
        { success: false, error: "userId, type, title, and body are required" },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();
    const { data: inserted, error } = await supabase
      .from("notifications")
      .insert({
        user_id: userId,
        type,
        title,
        body,
        data: data || {},
        read: false,
      })
      .select()
      .single();

    if (error) throw error;

    const notification = {
      id: inserted.id,
      userId: inserted.user_id,
      type: inserted.type,
      title: inserted.title,
      body: inserted.body,
      data: inserted.data || {},
      read: inserted.read ?? false,
      createdAt: inserted.created_at,
    };

    return NextResponse.json({ success: true, notification });
  } catch (err: any) {
    console.error("POST /api/notifications error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to create notification" },
      { status: 500 }
    );
  }
}
