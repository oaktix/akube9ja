"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { 
  Lock, 
  EnvelopeSimple, 
  ArrowRight, 
  ShieldCheck, 
  Eye, 
  EyeSlash, 
  CheckCircle 
} from "@phosphor-icons/react";
import { useAuth } from "@/context/AuthContext";
import { SEEDED_ACCOUNTS } from "@/lib/users";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectUrl = searchParams.get("redirect") || "/dashboard";
  const errorMsg = searchParams.get("error");

  const { loginWithCredentials } = useAuth();
  // Empty by default as requested: all accounts logged out by default
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage("");

    setTimeout(() => {
      const res = loginWithCredentials(email, password);
      setIsLoading(false);

      if (res.success) {
        const account = SEEDED_ACCOUNTS.find((a) => a.email.toLowerCase() === email.toLowerCase());
        if (account?.role === "admin") {
          router.push("/admin");
        } else {
          router.push(redirectUrl);
        }
      } else {
        setErrorMessage(res.error || "Invalid credentials.");
      }
    }, 400);
  };

  const handleSelectAccount = (seededEmail: string, seededPass: string) => {
    setEmail(seededEmail);
    setPassword(seededPass);
    setErrorMessage("");
  };

  return (
    <div className="min-h-[85vh] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      {/* Centered Payce-style card */}
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        {/* Brand Lockup */}
        <div className="flex justify-center">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-700 text-white font-black text-xl shadow-md group-hover:bg-brand-800 transition-colors">
              A
            </div>
            <span className="text-2xl font-brand font-black tracking-tight text-stone-900">
              Akube<span className="text-brand-700">9ja</span>
            </span>
          </Link>
        </div>

        <h2 className="mt-6 text-center text-2xl sm:text-3xl font-black tracking-tight text-stone-900">
          Sign In
        </h2>
        <p className="mt-1 text-center text-xs text-stone-500">
          Access your verified marketplace account &amp; escrow wallet
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 sm:px-10 rounded-3xl border border-stone-200 shadow-xl space-y-6">
          {errorMsg === "admin_required" && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 font-semibold">
              Admin privileges required to access the Platform Command Center.
            </div>
          )}

          {errorMessage && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 font-semibold">
              {errorMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-stone-500 block mb-1">
                Email Address
              </label>
              <div className="relative flex items-center">
                <EnvelopeSimple weight="bold" className="absolute left-3.5 h-4 w-4 text-stone-400" />
                <input
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 py-2.5 pl-10 pr-4 text-xs font-semibold text-stone-900 focus:border-brand-700 focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold uppercase tracking-wider text-stone-500">
                  Password
                </label>
                <Link href="#" className="text-xs font-semibold text-brand-700 hover:underline">
                  Forgot?
                </Link>
              </div>
              <div className="relative flex items-center">
                <Lock weight="bold" className="absolute left-3.5 h-4 w-4 text-stone-400" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 py-2.5 pl-10 pr-10 text-xs font-semibold text-stone-900 focus:border-brand-700 focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 text-stone-400 hover:text-stone-700"
                >
                  {showPassword ? <EyeSlash weight="bold" className="h-4 w-4" /> : <Eye weight="bold" className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-brand-700 py-3 text-xs font-bold text-white shadow-md hover:bg-brand-800 disabled:opacity-50 transition-colors"
            >
              <span>{isLoading ? "Signing In..." : "Sign In"}</span>
              <ArrowRight weight="bold" className="h-4 w-4" />
            </button>
          </form>

          {/* Seeded Accounts Helper (Payce-style clean select) */}
          <div className="pt-2 border-t border-stone-100">
            <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 block mb-2">
              Fast Demo Accounts (Click to Autofill):
            </span>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <button
                type="button"
                onClick={() => handleSelectAccount("seller@akube9ja.com", "Seller123!")}
                className={`p-2 rounded-xl border text-left transition-colors ${
                  email === "seller@akube9ja.com"
                    ? "border-brand-700 bg-brand-50 text-brand-900 font-bold"
                    : "border-stone-200 text-stone-700 hover:bg-stone-50"
                }`}
              >
                <div>Verified Seller</div>
                <div className="text-[10px] text-stone-400">Emeka Okafor</div>
              </button>

              <button
                type="button"
                onClick={() => handleSelectAccount("buyer@akube9ja.com", "Buyer123!")}
                className={`p-2 rounded-xl border text-left transition-colors ${
                  email === "buyer@akube9ja.com"
                    ? "border-brand-700 bg-brand-50 text-brand-900 font-bold"
                    : "border-stone-200 text-stone-700 hover:bg-stone-50"
                }`}
              >
                <div>Verified Buyer</div>
                <div className="text-[10px] text-stone-400">Tunde Bakare</div>
              </button>

              <button
                type="button"
                onClick={() => handleSelectAccount("admin@akube9ja.com", "Admin123!")}
                className={`p-2 rounded-xl border text-left transition-colors ${
                  email === "admin@akube9ja.com"
                    ? "border-brand-700 bg-brand-50 text-brand-900 font-bold"
                    : "border-stone-200 text-stone-700 hover:bg-stone-50"
                }`}
              >
                <div>Platform Admin</div>
                <div className="text-[10px] text-stone-400">Chinedu Admin</div>
              </button>

              <button
                type="button"
                onClick={() => handleSelectAccount("user@akube9ja.com", "User123!")}
                className={`p-2 rounded-xl border text-left transition-colors ${
                  email === "user@akube9ja.com"
                    ? "border-brand-700 bg-brand-50 text-brand-900 font-bold"
                    : "border-stone-200 text-stone-700 hover:bg-stone-50"
                }`}
              >
                <div>New User</div>
                <div className="text-[10px] text-stone-400">Amina Yusuf</div>
              </button>
            </div>
          </div>

          <div className="text-center text-xs text-stone-500 pt-2 border-t border-stone-100">
            Don&apos;t have an account?{" "}
            <Link href="/signup" className="font-bold text-brand-700 hover:underline">
              Create an account
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-xs text-stone-400">Loading sign in...</div>}>
      <LoginForm />
    </Suspense>
  );
}
