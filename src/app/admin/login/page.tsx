"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, Lock, EnvelopeSimple, ArrowRight, Eye, EyeSlash, Warning } from "@phosphor-icons/react";
import { useAuth } from "@/context/AuthContext";
import { AkubeLogo } from "@/components/ui/AkubeLogo";

export default function AdminLoginPage() {
  const router = useRouter();
  const { loginWithCredentials, endSession } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    try {
      const res = await loginWithCredentials(email.trim(), password);
      setIsLoading(false);

      if (res.success && res.user?.role === "admin") {
        router.push("/admin");
      } else if (res.success) {
        await endSession();
        setError("This is not an admin account. Use the user login below.");
      } else {
        setError("Invalid admin credentials. Access denied.");
      }
    } catch {
      setIsLoading(false);
      setError("An unexpected error occurred.");
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#1d1d1f] px-4">
      {/* Subtle background gradient */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse at top, #2d2d2f 0%, #1d1d1f 60%)",
        }}
      />

      <div className="relative z-10 w-full max-w-sm space-y-6">
        {/* Header */}
        <div className="text-center space-y-3">
          <div className="flex justify-center">
            <AkubeLogo variant="on-dark" size="lg" href="/" />
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-3 py-1">
            <ShieldCheck className="h-3.5 w-3.5 text-rose-400" weight="fill" />
            <span className="text-[11px] font-semibold text-rose-400 tracking-wider uppercase">
              Platform Command Center
            </span>
          </div>

          <h1 className="text-xl font-semibold text-white tracking-tight">
            Admin Access
          </h1>
          <p className="text-xs text-stone-500">
            Restricted to authorised platform administrators only
          </p>
        </div>

        {/* Card */}
        <div className="rounded-[22px] border border-white/10 bg-white/5 backdrop-blur-sm p-6 sm:p-8 space-y-5">
          {error && (
            <div className="flex items-start gap-2 rounded-[12px] border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5">
              <Warning className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" weight="fill" />
              <p className="text-xs font-medium text-rose-400">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Admin email input */}
            <div>
              <label className="text-[11px] font-medium uppercase tracking-wider text-stone-500 block mb-1">
                Admin Account
              </label>
              <div className="relative flex items-center">
                <EnvelopeSimple weight="bold" className="absolute left-3.5 h-4 w-4 text-stone-500" />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-full border border-white/10 bg-white/5 py-2.5 pl-10 pr-4 text-xs text-white placeholder-stone-600 focus:border-rose-500/50 focus:outline-none transition-colors"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="text-[11px] font-medium uppercase tracking-wider text-stone-500 block mb-1">
                Admin Password
              </label>
              <div className="relative flex items-center">
                <Lock
                  weight="bold"
                  className="absolute left-3.5 h-4 w-4 text-stone-500"
                />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-full border border-white/10 bg-white/5 py-2.5 pl-10 pr-10 text-xs text-white placeholder-stone-600 focus:border-rose-500/50 focus:outline-none transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 text-stone-500 hover:text-stone-300 transition-colors"
                  tabIndex={-1}
                >
                  {showPassword ? (
                    <EyeSlash weight="bold" className="h-4 w-4" />
                  ) : (
                    <Eye weight="bold" className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading || !password}
              className="w-full flex items-center justify-center gap-2 rounded-full bg-rose-600 py-3 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-50 active:scale-[0.98] transition-all"
            >
              <span>{isLoading ? "Verifying..." : "Access Command Center"}</span>
              <ArrowRight weight="bold" className="h-4 w-4" />
            </button>
          </form>

          <div className="border-t border-white/5 pt-4">
            <p className="text-center text-[11px] text-stone-600">
              Not an admin?{" "}
              <a
                href="/login"
                className="font-semibold text-stone-400 hover:text-stone-300 transition-colors"
              >
                Go to user login
              </a>
            </p>
          </div>
        </div>

        {/* Legal footnote */}
        <p className="text-center text-[11px] text-stone-700 leading-relaxed px-4">
          All admin actions are logged and audited. Unauthorised access is a
          criminal offence under the CFRN.
        </p>
      </div>
    </div>
  );
}
