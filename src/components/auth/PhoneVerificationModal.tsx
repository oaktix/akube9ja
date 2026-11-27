"use client";

import { useState, useEffect } from "react";
import { Phone, Warning, ArrowRight, X, CheckCircle } from "@phosphor-icons/react";
import { useAuth } from "@/context/AuthContext";
import { formatPhoneToE164 } from "@/lib/rimbra";

interface PhoneVerificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  phone: string;
}

export function PhoneVerificationModal({
  isOpen,
  onClose,
  phone,
}: PhoneVerificationModalProps) {
  const { verifyPhoneOtp } = useAuth();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<"otp" | "verified">("otp");
  const [resendSeconds, setResendSeconds] = useState(30);
  const [resendEnabled, setResendEnabled] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setResendSeconds((prev) => {
        if (prev <= 1) {
          setResendEnabled(true);
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formattedPhone = formatPhoneToE164(phone) || phone;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!/^\d{6}$/.test(code.trim())) {
      setError("Please enter a valid 6-digit code.");
      return;
    }

    setLoading(true);
    try {
      const res = await verifyPhoneOtp({ phone: formattedPhone, code: code.trim() });
      setLoading(false);
      if (!res.success) {
        setError(res.error || "Verification failed. Please try again.");
        return;
      }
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
      const res = await fetch("/api/auth/send-phone-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: formattedPhone }),
      });
      const data = await res.json();
      setLoading(false);
      if (!res.ok || !data.success) {
        setError(data.error || "Failed to resend code.");
        return;
      }
      setResendEnabled(false);
      setResendSeconds(30);
    } catch {
      setLoading(false);
      setError("Failed to resend code.");
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-[22px] border border-stone-200 bg-white p-6 shadow-2xl animate-in fade-in zoom-in-95">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-50 text-brand-700 mb-4">
          <Phone className="h-6 w-6" />
        </div>

        <h3 className="text-base font-semibold text-stone-900 text-center mb-1">
          Verify Your Phone Number
        </h3>
        <p className="text-xs text-stone-500 text-center mb-6">
          A 6-digit code has been sent to <strong>{formattedPhone}</strong> via WhatsApp. Enter it below to verify your account.
        </p>

        {step === "otp" && (
          <>
            {error && (
              <div className="flex items-start gap-2 rounded-[12px] border border-rose-200 bg-rose-50 px-3.5 py-2.5 mb-4">
                <Warning className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" weight="fill" />
                <p className="text-xs text-rose-700 font-medium">{error}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="relative">
                <Phone weight="bold" className="absolute left-3.5 h-4 w-4 text-stone-400" />
                <input
                  type="tel"
                  required
                  maxLength={6}
                  autoComplete="one-time-code"
                  placeholder="000000"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className="w-full rounded-full border border-stone-200 bg-stone-50 py-2.5 pl-10 pr-4 text-xs text-stone-900 focus:border-brand-700 focus:bg-white focus:outline-none transition-colors"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 rounded-full bg-[#1d1d1f] py-3 text-xs font-semibold text-white hover:bg-black disabled:opacity-40 active:scale-[0.98] transition-all"
              >
                <span>{loading ? "Verifying..." : "Verify Phone"}</span>
                <ArrowRight weight="bold" className="h-4 w-4" />
              </button>
            </form>

            <div className="flex items-center justify-between text-[11px] text-stone-500 mt-2">
              {!resendEnabled && (
                <span>Resend code in {resendSeconds}s</span>
              )}
              {resendEnabled && (
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={loading}
                  className="text-xs font-semibold text-brand-700 hover:text-brand-900 underline hover:no-underline disabled:opacity-50"
                >
                  Resend code
                </button>
              )}
            </div>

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

        {step === "verified" && (
          <div className="flex flex-col items-center gap-3 text-center py-4">
            <div className="h-12 w-12 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600">
              <CheckCircle weight="fill" className="h-6 w-6" />
            </div>
            <h4 className="text-sm font-semibold text-stone-900">Phone Verified!</h4>
            <p className="text-xs text-stone-500">
              Your phone number is now verified. You can continue using your account.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
