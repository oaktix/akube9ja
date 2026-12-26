// Creates the platform admin, or resets the password of an existing one.
// PowerShell:  $env:ADMIN_EMAIL="you@example.com"; $env:ADMIN_PASSWORD="..."; npm run admin:set
import { createClient } from "@supabase/supabase-js";

const { ADMIN_EMAIL, ADMIN_PASSWORD, NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env;
const fail = (message) => {
  console.error(message);
  process.exit(1);
};

if (!NEXT_PUBLIC_SUPABASE_URL || !SUPABASE_SECRET_KEY) fail("Supabase keys are missing from .env.local.");
if (!ADMIN_EMAIL || !ADMIN_PASSWORD) fail("Set ADMIN_EMAIL and ADMIN_PASSWORD first.");
if (ADMIN_PASSWORD.length < 12) fail("Use an admin password of at least 12 characters.");

const email = ADMIN_EMAIL.toLowerCase().trim();
const supabase = createClient(NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const { data: profile, error: profileErr } = await supabase
  .from("profiles").select("id, role").eq("email", email).maybeSingle();
if (profileErr) fail(profileErr.message);

let id = profile?.id;
const existing = id ? (await supabase.auth.admin.getUserById(id)).data?.user : null;

if (existing) {
  const { error } = await supabase.auth.admin.updateUserById(id, { password: ADMIN_PASSWORD, email_confirm: true });
  if (error) fail(error.message);
} else {
  const { data, error } = await supabase.auth.admin.createUser({
    ...(id ? { id } : {}),
    email,
    password: ADMIN_PASSWORD,
    email_confirm: true,
    user_metadata: { full_name: "Platform Admin" },
  });
  if (error) fail(error.message);
  id = data.user.id;
}

// A database trigger may already have created the profile for a new user
const { data: updated, error } = await supabase
  .from("profiles").update({ role: "admin" }).eq("id", id).select("id");
if (error) fail(error.message);
if (!updated.length) {
  const { error: insertErr } = await supabase
    .from("profiles").insert({ id, email, role: "admin", full_name: "Platform Admin" });
  if (insertErr) fail(insertErr.message);
}
console.log(`Admin ready: ${email}`);
