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
} from "@phosphor-icons/react";
import { useAuth } from "@/context/AuthContext";
import { AkubeLogo } from "@/components/ui/AkubeLogo";
import { ForgotPasswordModal } from "@/components/auth/ForgotPasswordModal";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  // Only follow links inside this app
  const redirectParam = searchParams.get("redirect") || "";
  const redirectUrl = /^\/(?![\/\\])/.test(redirectParam) ? redirectParam : "/dashboard";
  const errorMsg = searchParams.get("error");

  const { loginWithCredentials, endSession } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isForgotOpen, setIsForgotOpen] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage("");

    try {
      const res = await loginWithCredentials(email, password);
      setIsLoading(false);

      if (res.success && res.user?.role === "admin") {
        await endSession();
        setErrorMessage("Admin accounts cannot be used here. Sign in with a buyer or seller account, or use the Admin Portal below.");
      } else if (res.success) {
        router.push(redirectUrl);
      } else {
        setErrorMessage(res.error || "Invalid email or password.");
      }
    } catch {
      setIsLoading(false);
      setErrorMessage("An unexpected error occurred. Please try again.");
    }
  };

  return (
    <div className="min-h-[85vh] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 bg-[#f5f5f7]">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center">
          <AkubeLogo variant="on-light" size="lg" href="/" />
        </div>

        <h2 className="mt-6 text-center text-2xl sm:text-3xl font-semibold tracking-tight text-stone-900">
          Sign In
        </h2>
        <p className="mt-1 text-center text-xs text-stone-500">
          Access your verified marketplace account &amp; escrow wallet
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 sm:px-10 rounded-[22px] border border-stone-200 space-y-5">
          {errorMsg === "member_required" && (
            <div className="rounded-[12px] border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 font-medium">
              You are signed in as an admin. Sign in with a buyer or seller account to open this page. This will sign you out of admin.
            </div>
          )}

          {errorMessage && (
            <div className="rounded-[12px] border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 font-medium">
              {errorMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email */}
            <div>
              <label className="text-xs font-medium uppercase tracking-wider text-stone-500 block mb-1">
                Email Address
              </label>
              <div className="relative flex items-center">
                <EnvelopeSimple weight="bold" className="absolute left-3.5 h-4 w-4 text-stone-400" />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-full border border-stone-200 bg-stone-50 py-2.5 pl-10 pr-4 text-xs text-stone-900 focus:border-brand-700 focus:bg-white focus:outline-none transition-colors"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium uppercase tracking-wider text-stone-500">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setIsForgotOpen(true)}
                  className="text-xs font-semibold text-brand-700 hover:underline cursor-pointer"
                >
                  Forgot?
                </button>
              </div>
              <div className="relative flex items-center">
                <Lock weight="bold" className="absolute left-3.5 h-4 w-4 text-stone-400" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-full border border-stone-200 bg-stone-50 py-2.5 pl-10 pr-10 text-xs text-stone-900 focus:border-brand-700 focus:bg-white focus:outline-none transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 text-stone-400 hover:text-stone-700"
                  tabIndex={-1}
                >
                  {showPassword
                    ? <EyeSlash weight="bold" className="h-4 w-4" />
                    : <Eye weight="bold" className="h-4 w-4" />
                  }
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-2 rounded-full bg-[#1d1d1f] py-3 text-xs font-semibold text-white hover:bg-black disabled:opacity-50 active:scale-[0.98] transition-all"
            >
              <span>{isLoading ? "Signing In..." : "Sign In"}</span>
              <ArrowRight weight="bold" className="h-4 w-4" />
            </button>
          </form>

          {/* Security note */}
          <div className="flex items-center gap-2 rounded-[12px] bg-stone-50 border border-stone-100 px-3.5 py-2.5">
            <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
            <p className="text-[11px] text-stone-500 leading-relaxed">
              Your account is protected by CBN-compliant escrow and mandatory NIN verification.
            </p>
          </div>

          <div className="text-center text-xs text-stone-500 pt-1 border-t border-stone-100 flex flex-col gap-2">
            <div>
              Don&apos;t have an account?{" "}
              <Link href="/signup" className="font-semibold text-brand-700 hover:underline">
                Create an account
              </Link>
            </div>
            <div>
              Platform Administrator?{" "}
              <Link href="/admin/login" className="font-semibold text-stone-700 hover:underline">
                Admin Portal &rarr;
              </Link>
            </div>
          </div>
        </div>
      </div>

      <ForgotPasswordModal
        isOpen={isForgotOpen}
        onClose={() => setIsForgotOpen(false)}
        initialPhone=""
      />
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
