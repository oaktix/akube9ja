import { NextResponse } from "next/server";
import { saveSubscription } from "@/lib/pushServer";
import { useAuth } from "@/context/AuthContext";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { subscription, userId, email, role } = body;

    if (!subscription || !subscription.endpoint) {
      return NextResponse.json(
        { error: "Invalid subscription payload" },
        { status: 400 }
      );
    }

    const saved = await saveSubscription(subscription, { userId, email, role });
    return NextResponse.json({ success: true, recordId: saved.id });
  } catch (err: any) {
    console.error("Error saving push subscription:", err);
    return NextResponse.json(
      { error: err?.message || "Internal server error" },
      { status: 500 }
    );
  }
}
