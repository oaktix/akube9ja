import { createClient } from "@supabase/supabase-js";

// Note: SUPABASE_SECRET_KEY bypasses Row Level Security (RLS).
// NEVER expose this client to the browser. Only use in server routes / actions.
export function createAdminClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://your-project-id.supabase.co";
  // Modern Supabase Secret Key only (Legacy service_role keys retired)
  const secretKey =
    process.env.SUPABASE_SECRET_KEY ||
    "sb_sec_placeholder";

  return createClient(supabaseUrl, secretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

