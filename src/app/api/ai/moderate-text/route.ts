import { NextResponse } from "next/server";
import { requireUser } from "@/lib/apiAuth";
import { analyzeListingTextForContacts } from "@/lib/openrouter";

export async function POST(request: Request) {
  try {
    const auth = await requireUser();
    if (auth.response) return auth.response;

    const body = await request.json();
    const { title = "", description = "" } = body;

    if (!title && !description) {
      return NextResponse.json({
        allowed: false,
        reasons: ["Title and description cannot be empty."],
        instructions: "Please enter a valid title and detailed description of the physical item.",
      }, { status: 400 });
    }

    const result = await analyzeListingTextForContacts(title, description);
    return NextResponse.json(result);
  } catch (err: any) {
    console.error("Error in AI text moderation route:", err);
    return NextResponse.json({
      allowed: true,
      reasons: [],
      instructions: "The automatic text check is unavailable right now.",
    });
  }
}

