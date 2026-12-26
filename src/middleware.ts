import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Refreshes the Supabase session and guards private pages. Admin and member accounts are separate:
 * an admin must sign in with a member account to open member pages, and the other way round.
 */
export async function middleware(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key || request.nextUrl.pathname === "/admin/login") return NextResponse.next();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const { data } = await supabase.auth.getUser();
  const isAdminArea = request.nextUrl.pathname.startsWith("/admin");
  let wrongAccount = false;
  if (data.user) {
    const { data: profile, error } = await supabase
      .from("profiles").select("role").eq("id", data.user.id).maybeSingle();
    // If the role cannot be read, let the page load: every API route checks the role again
    wrongAccount = !error && (profile?.role === "admin") !== isAdminArea;
    if (!wrongAccount) return response;
  }

  const loginUrl = new URL(isAdminArea ? "/admin/login" : "/login", request.url);
  if (!isAdminArea) {
    loginUrl.searchParams.set("redirect", request.nextUrl.pathname + request.nextUrl.search);
  }
  if (wrongAccount) loginUrl.searchParams.set("error", isAdminArea ? "admin_required" : "member_required");

  // Keep any session cookies that were refreshed above
  const redirect = NextResponse.redirect(loginUrl);
  response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  return redirect;
}

export const config = {
  matcher: ["/dashboard/:path*", "/admin/:path*", "/onboarding"],
};
