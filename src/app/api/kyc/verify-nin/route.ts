import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireActiveUser } from "@/lib/apiAuth";
import { keyedHash, readSignedPayload, signPayload } from "@/lib/secureTokens";
import { verifyNin, namesMatch } from "@/lib/zeeh";

interface NinConfirmation {
  userId: string;
  ninHash: string;
  fullName: string;
  dateOfBirth: string;
}

const formatNamePart = (part: unknown) =>
  typeof part === "string"
    ? part.trim().split(/\s+/).filter(Boolean)
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()).join(" ")
    : "";

/** True if this NIN is already attached to a different account. */
async function ninBelongsToSomeoneElse(ninHash: string, userId: string) {
  const { data, error } = await createAdminClient()
    .from("profiles").select("id").eq("nin", ninHash).neq("id", userId).limit(1);
  if (error) throw error;
  return Boolean(data?.length);
}

const ninTaken = () =>
  NextResponse.json({ success: false, error: "This NIN is already linked to another account." }, { status: 409 });

/**
 * Step 1: POST { nin, name? }     - looks up the record and returns a signed confirmToken.
 * Step 2: POST { confirmToken }   - saves the verified identity from the token, not from the browser.
 */
export async function POST(request: NextRequest) {
  try {
    const auth = await requireActiveUser();
    if (auth.response) return auth.response;
    const userId = auth.user.id;
    const body = await request.json();
    const supabase = createAdminClient();

    if (body.confirmToken) {
      const confirmed = readSignedPayload<NinConfirmation>("nin", body.confirmToken);
      if (!confirmed || confirmed.userId !== userId) {
        return NextResponse.json(
          { success: false, error: "This confirmation has expired. Please look up your NIN again." },
          { status: 400 }
        );
      }
      if (await ninBelongsToSomeoneElse(confirmed.ninHash, userId)) return ninTaken();

      const { error } = await supabase
        .from("profiles")
        .update({
          full_name: confirmed.fullName,
          date_of_birth: confirmed.dateOfBirth || null,
          nin: confirmed.ninHash,
          is_nin_verified: true,
          updated_at: new Date().toISOString(),
        })
        .eq("id", userId);
      if (error?.code === "23505") return ninTaken();
      if (error) throw error;
      return NextResponse.json({ success: true, verified: true, saved: true });
    }

    const nin = String(body.nin ?? "").trim();
    if (!/^\d{11}$/.test(nin)) {
      return NextResponse.json({ success: false, error: "NIN must be exactly 11 digits." }, { status: 400 });
    }

    const { data: profile, error: profileErr } = await supabase
      .from("profiles").select("is_nin_verified, date_of_birth").eq("id", userId).maybeSingle();
    if (profileErr) throw profileErr;
    if (profile?.is_nin_verified && profile.date_of_birth) {
      return NextResponse.json({ success: false, error: "Your NIN is already verified." }, { status: 409 });
    }

    // Checked before the paid lookup
    const ninHash = keyedHash("nin", nin);
    if (await ninBelongsToSomeoneElse(ninHash, userId)) return ninTaken();

    const result = await verifyNin(nin);
    if (!result.success || !result.verified || !result.data) {
      return NextResponse.json(
        { success: false, error: result.error || "NIN verification failed." },
        { status: 400 }
      );
    }

    const d = result.data as any;
    const firstName = formatNamePart(d.firstName ?? d.firstname ?? d.first_name);
    const middleName = formatNamePart(d.middleName ?? d.middlename ?? d.middle_name);
    const lastName = formatNamePart(d.lastName ?? d.lastname ?? d.last_name ?? d.surname);
    const dateOfBirth = String(d.dateOfBirth ?? d.date_of_birth ?? d.birthdate ?? d.dob ?? "").trim();
    const fullName = [firstName, middleName, lastName].filter(Boolean).join(" ");

    if (!firstName || !lastName) {
      return NextResponse.json(
        { success: false, error: "The NIN record came back without a full name. Please contact support." },
        { status: 502 }
      );
    }

    if (typeof body.name === "string" && body.name.trim() && !namesMatch(body.name, firstName, lastName, middleName)) {
      return NextResponse.json(
        { success: false, error: "The name on this NIN record does not match the name you provided." },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      verified: true,
      mocked: result.mocked || undefined,
      confirmToken: signPayload("nin", { userId, ninHash, fullName, dateOfBirth }, 15 * 60),
      data: { firstName, middleName, lastName, fullName, dateOfBirth },
    });
  } catch (err) {
    console.error("POST /api/kyc/verify-nin error:", err);
    return NextResponse.json({ success: false, error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
