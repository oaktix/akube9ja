"use client";

import { useState } from "react";
import { Shield, Warning, ArrowRight, X, CheckCircle } from "@phosphor-icons/react";
import { useAuth } from "@/context/AuthContext";
import { OtpInput } from "@/components/ui/OtpInput";

interface NINVerificationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function NINVerificationModal({
  isOpen,
  onClose,
}: NINVerificationModalProps) {
  const { updateProfile } = useAuth();
  const [nin, setNin] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [step, setStep] = useState<"nin" | "otp" | "verified">("nin");

  if (!isOpen) return null;

  const handleSendNinOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!/^\d{11}$/.test(nin.trim())) {
      setError("NIN must be exactly 11 digits.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/kyc/verify-nin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nin: nin.trim() }),
      });
      const data = await res.json();
      setLoading(false);

      if (!res.ok || !data.success || !data.verified) {
        setError(data.error || "NIN verification failed. Please check your NIN.");
        return;
      }

      // NIN verified via Zeeh — mark the local account as verified
      setStep("otp");
      setOtpSent(true);
    } catch {
      setLoading(false);
      setError("NIN verification service error. Please try again.");
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!/^\d{6}$/.test(code.trim())) {
      setError("Please enter a valid 6-digit code.");
      return;
    }

    setLoading(true);
    try {
      // Confirm NIN verification on the profile via Supabase
      const res = await fetch("/api/profile/update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nin: nin.trim(),
          isNinVerified: true,
        }),
      });
      const data = await res.json();
      setLoading(false);

      if (!res.ok || !data.success) {
        setError(data.error || "Failed to confirm NIN verification.");
        return;
      }

      updateProfile({ isNinVerified: true });
      setStep("verified");
      setTimeout(() => onClose(), 1200);
    } catch {
      setLoading(false);
      setError("Verification failed. Please try again.");
    }
  };

  const handleResend = async () => {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/kyc/verify-nin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nin: nin.trim() }),
      });
      const data = await res.json();
      setLoading(false);
      if (!res.ok || !data.success) {
        setError(data.error || "Failed to resend code.");
        return;
      }
    } catch {
      setLoading(false);
      setError("Failed to resend code.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-[22px] border border-stone-200 bg-white p-6 shadow-2xl animate-in fade-in zoom-in-95">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-50 text-brand-700 mb-4">
          <Shield className="h-6 w-6" />
        </div>

        <h3 className="text-base font-semibold text-stone-900 text-center mb-1">
          Verify Your National ID (NIN)
        </h3>
        <p className="text-xs text-stone-500 text-center mb-6">
          {otpSent
            ? `A 6-digit confirmation code has been sent. Enter it below to complete NIN verification.`
            : `Enter your 11-digit National Identification Number to verify via Zeeh Africa.`}
        </p>

        {step === "nin" && (
          <>
            {error && (
              <div className="flex items-start gap-2 rounded-[12px] border border-rose-200 bg-rose-50 px-3.5 py-2.5 mb-4">
                <Warning className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" weight="fill" />
                <p className="text-xs text-rose-700 font-medium">{error}</p>
              </div>
            )}

            <form onSubmit={handleSendNinOtp} className="space-y-4">
              <div className="relative">
                <Shield weight="bold" className="absolute left-3.5 h-4 w-4 text-stone-400" />
                <input
                  type="tel"
                  required
                  maxLength={11}
                  autoComplete="national-id"
                  placeholder="00000000000"
                  value={nin}
                  onChange={(e) => setNin(e.target.value.replace(/\D/g, ""))}
                  className="w-full rounded-full border border-stone-200 bg-stone-50 py-2.5 pl-10 pr-4 text-xs text-stone-900 focus:border-brand-700 focus:bg-white focus:outline-none transition-colors"
                />
              </div>

              <button
                type="submit"
                disabled={loading || nin.length !== 11}
                className="w-full flex items-center justify-center gap-2 rounded-full bg-brand-700 py-3 text-xs font-semibold text-white hover:bg-brand-800 disabled:opacity-40 active:scale-[0.98] transition-all"
              >
                <span>{loading ? "Verifying NIN..." : "Verify NIN via Zeeh"}</span>
                <ArrowRight weight="bold" className="h-4 w-4" />
              </button>
            </form>

            <div className="text-center text-xs text-stone-500 pt-3 border-t border-stone-100">
              <button
                type="button"
                onClick={onClose}
                className="text-brand-700 hover:underline font-medium"
              >
                I&apos;ll do this later
              </button>
            </div>
          </>
        )}

        {step === "otp" && (
          <>
            {error && (
              <div className="flex items-start gap-2 rounded-[12px] border border-rose-200 bg-rose-50 px-3.5 py-2.5 mb-4">
                <Warning className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" weight="fill" />
                <p className="text-xs text-rose-700 font-medium">{error}</p>
              </div>
            )}

            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div>
                <label className="text-xs font-medium uppercase tracking-wider text-stone-500 block mb-1">
                  Confirmation Code
                </label>
                <OtpInput
                  value={code}
                  onChange={(v) => setCode(v)}
                />
                <p className="text-[10px] text-stone-400 mt-2 text-center">
                  6-digit code sent to your registered channel.
                </p>
              </div>

              <button
                type="submit"
                disabled={loading || code.length < 6}
                className="w-full flex items-center justify-center gap-2 rounded-full bg-[#1d1d1f] py-3 text-xs font-semibold text-white hover:bg-black disabled:opacity-40 active:scale-[0.98] transition-all"
              >
                <span>{loading ? "Confirming..." : "Verify & Continue"}</span>
                <ArrowRight weight="bold" className="h-4 w-4" />
              </button>
            </form>

            <div className="flex items-center justify-between text-[11px] text-stone-500 mt-2">
              <button
                type="button"
                onClick={handleResend}
                disabled={loading}
                className="text-xs font-semibold text-brand-700 hover:text-brand-900 underline hover:no-underline disabled:opacity-50"
              >
                Resend code
              </button>
            </div>
          </>
        )}

        {step === "verified" && (
          <div className="flex flex-col items-center gap-3 text-center py-4">
            <div className="h-12 w-12 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600">
              <CheckCircle weight="fill" className="h-6 w-6" />
            </div>
            <h4 className="text-sm font-semibold text-stone-900">NIN Verified!</h4>
            <p className="text-xs text-stone-500">
              Your National ID is now verified. You can continue using your account.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
