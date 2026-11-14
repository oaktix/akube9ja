import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://your-project-id.supabase.co";
  // Modern Supabase Publishable Key only (Legacy keys retired)
  const publishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    "sb_pub_placeholder";

  return createBrowserClient(url, publishableKey);
}

