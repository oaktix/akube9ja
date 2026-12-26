import { NextResponse } from "next/server";
import { requireUser } from "@/lib/apiAuth";
import { saveSubscription } from "@/lib/pushServer";

export async function POST(request: Request) {
  try {
    const auth = await requireUser();
    if (auth.response) return auth.response;

    const { subscription } = await request.json();

    if (!subscription || !subscription.endpoint) {
      return NextResponse.json(
        { error: "Invalid subscription payload" },
        { status: 400 }
      );
    }

    const saved = await saveSubscription(subscription, {
      userId: auth.user.id,
      role: auth.user.isAdmin ? "admin" : "user",
    });
    if (!saved.success) {
      return NextResponse.json({ success: false, error: "Could not save your notification settings." }, { status: 500 });
    }
    return NextResponse.json({ success: true, recordId: saved.id });
  } catch (err: any) {
    console.error("Error saving push subscription:", err);
    return NextResponse.json(
      { error: err?.message || "Internal server error" },
      { status: 500 }
    );
  }
}
