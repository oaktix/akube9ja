import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  isAdmin: boolean;
  isBanned: boolean;
}

type AuthResult =
  | { user: SessionUser; response?: undefined }
  | { user?: undefined; response: NextResponse };

const deny = (status: number, error: string, code: string): AuthResult => ({
  response: NextResponse.json({ success: false, error, code }, { status }),
});

/** Resolves the caller from their verified Supabase session cookie, or null. */
export async function getSessionUser(): Promise<SessionUser | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;

  const { data: profile, error: profileErr } = await createAdminClient()
    .from("profiles")
    .select("full_name, email, role, is_banned")
    .eq("id", data.user.id)
    .maybeSingle();

  if (profileErr) throw new Error(`Could not load session profile: ${profileErr.message}`);

  return {
    id: data.user.id,
    email: data.user.email || profile?.email || "",
    name: profile?.full_name || "Member",
    isAdmin: profile?.role === "admin",
    isBanned: profile?.is_banned === true,
  };
}

/** Requires a signed-in user. Never trust a userId sent by the client. */
export async function requireUser(): Promise<AuthResult> {
  const user = await getSessionUser();
  return user ? { user } : deny(401, "Please sign in to continue.", "UNAUTHENTICATED");
}

/** Requires a signed-in user who is not banned. Use for marketplace writes. */
export async function requireActiveUser(): Promise<AuthResult> {
  const auth = await requireUser();
  if (auth.user?.isBanned) {
    return deny(403, "Your account is suspended. Please contact support.", "BANNED");
  }
  return auth;
}

/** Requires an active member account. Admins run the platform and never buy, sell or hold a wallet. */
export async function requireTrader(): Promise<AuthResult> {
  const auth = await requireActiveUser();
  if (auth.user?.isAdmin) {
    return deny(403, "Admin accounts cannot buy, sell or use a wallet.", "ADMIN_CANNOT_TRADE");
  }
  return auth;
}

/** Requires a signed-in user whose database role is admin. */
export async function requireAdmin(): Promise<AuthResult> {
  const auth = await requireUser();
  if (auth.user && !auth.user.isAdmin) {
    return deny(403, "Administrator access required.", "FORBIDDEN");
  }
  return auth;
}

/** Profile columns that are safe to show to anyone. */
export const PUBLIC_PROFILE_COLUMNS =
  "id, full_name, avatar_url, role, area, city, state, is_nin_verified, is_bvn_verified, rating, review_count, completed_deals, response_rate, created_at";
