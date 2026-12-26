"use client";

import { useState, useEffect, useRef } from "react";
import gsap from "gsap";
import { Phone, Warning, ArrowRight, ArrowLeft, X, CheckCircle, PencilSimple } from "@phosphor-icons/react";
import { useAuth } from "@/context/AuthContext";
import { formatPhoneToE164 } from "@/lib/phone";
import { OtpInput } from "@/components/ui/OtpInput";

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
  const { verifyPhoneOtp, changePhone } = useAuth();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [step, setStep] = useState<"otp" | "edit_phone" | "verified">("otp");
  const [activePhone, setActivePhone] = useState(phone);
  const [newPhoneInput, setNewPhoneInput] = useState(phone);
  const [resendSeconds, setResendSeconds] = useState(30);
  const [resendEnabled, setResendEnabled] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      setActivePhone(phone);
      setNewPhoneInput(phone);
      setCode("");
      setError("");
      setOtpSent(false);
      setStep("otp");
    }
  }, [isOpen, phone]);

  useEffect(() => {
    if (isOpen && cardRef.current) {
      gsap.fromTo(
        cardRef.current,
        { opacity: 0, scale: 0.94, y: 10 },
        { opacity: 1, scale: 1, y: 0, duration: 0.28, ease: "back.out(1.4)" }
      );
    }
  }, [isOpen]);

  useEffect(() => {
    if (!otpSent) return;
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
  }, [otpSent]);

  const formattedPhone = formatPhoneToE164(activePhone) || activePhone;

  const handleSendOtp = async () => {
    if (!formattedPhone) {
      setError("No phone number on file. Please enter your phone number below.");
      setStep("edit_phone");
      return;
    }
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
        setError(data.error || "Failed to send code.");
        return;
      }
      setResendEnabled(false);
      setResendSeconds(30);
      setOtpSent(true);
    } catch {
      setLoading(false);
      setError("Failed to send code.");
    }
  };

  const handleChangePhoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const digits = newPhoneInput.replace(/[\s\-\(\)]/g, "").trim();
    const localDigits = digits.startsWith("+234")
      ? `0${digits.slice(4)}`
      : digits.startsWith("234") && digits.length >= 13
        ? `0${digits.slice(3)}`
        : digits;

    setLoading(true);
    const res = await changePhone(localDigits);
    setLoading(false);

    if (!res.success) {
      setError(res.error || "Could not update phone number.");
      return;
    }

    const updatedPhone = res.phone || formatPhoneToE164(localDigits) || localDigits;
    setActivePhone(updatedPhone);
    setNewPhoneInput(updatedPhone);
    setCode("");
    setResendEnabled(false);
    setResendSeconds(30);
    setOtpSent(true);
    setStep("otp");
  };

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 sm:p-6 backdrop-blur-sm">
      <div
        ref={cardRef}
        className="relative w-full max-w-md max-h-[90vh] rounded-[22px] border border-stone-200 bg-white p-6 shadow-2xl overflow-y-auto overscroll-contain"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close phone verification modal"
          className="absolute right-4 top-4 rounded-full p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700 transition-colors"
        >
          <X weight="bold" className="h-4 w-4" />
        </button>

        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-brand-50 text-brand-700 mb-4">
          <Phone className="h-6 w-6" />
        </div>

        {step === "edit_phone" ? (
          <>
            <h3 className="text-base font-semibold text-stone-900 text-center mb-1">
              Update Phone Number
            </h3>
            <p className="text-xs text-stone-500 text-center mb-5">
              Enter the correct WhatsApp phone number below. We&apos;ll send a fresh 6-digit code and update your profile once you confirm it.
            </p>

            {error && (
              <div className="flex items-start gap-2 rounded-[12px] border border-rose-200 bg-rose-50 px-3.5 py-2.5 mb-4">
                <Warning className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" weight="fill" />
                <p className="text-xs text-rose-700 font-medium">{error}</p>
              </div>
            )}

            <form onSubmit={handleChangePhoneSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-stone-500 block">
                  WhatsApp Phone Number
                </label>
                <div className="relative flex items-center">
                  <Phone weight="bold" className="absolute left-3.5 h-4 w-4 text-stone-400" />
                  <input
                    type="tel"
                    inputMode="tel"
                    required
                    autoFocus
                    placeholder="08012345678"
                    value={newPhoneInput}
                    onChange={(e) => {
                      setNewPhoneInput(e.target.value);
                      setError("");
                    }}
                    className="w-full rounded-full border border-stone-200 bg-stone-50 py-2.5 pl-10 pr-4 font-mono text-xs text-stone-900 focus:border-brand-700 focus:bg-white focus:outline-none transition-colors"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setError("");
                    setStep("otp");
                  }}
                  disabled={loading}
                  className="flex items-center justify-center gap-1.5 rounded-full border border-stone-200 bg-white px-4 py-3 text-xs font-semibold text-stone-700 hover:bg-stone-50 active:scale-[0.98] transition-all"
                >
                  <ArrowLeft weight="bold" className="h-3.5 w-3.5" />
                  <span>Back</span>
                </button>
                <button
                  type="submit"
                  disabled={loading || !newPhoneInput.trim()}
                  className="flex-1 flex items-center justify-center gap-2 rounded-full bg-brand-700 py-3 text-xs font-semibold text-white hover:bg-brand-800 disabled:opacity-40 active:scale-[0.98] transition-all"
                >
                  <span>{loading ? "Updating & Sending..." : "Save & Send OTP"}</span>
                  <ArrowRight weight="bold" className="h-4 w-4" />
                </button>
              </div>
            </form>
          </>
        ) : step === "otp" ? (
          <>
            <h3 className="text-base font-semibold text-stone-900 text-center mb-1">
              Verify Your Phone Number
            </h3>
            <p className="text-xs text-stone-500 text-center mb-2">
              {otpSent ? (
                <>
                  A 6-digit code has been sent to{" "}
                  <strong className="text-stone-900 font-semibold font-mono">
                    {formattedPhone || "your phone"}
                  </strong>{" "}
                  via WhatsApp. Enter it below to verify your account.
                </>
              ) : (
                <>
                  Tap below to send a 6-digit verification code to{" "}
                  <strong className="text-stone-900 font-semibold font-mono">
                    {formattedPhone || "your phone"}
                  </strong>{" "}
                  via WhatsApp.
                </>
              )}
            </p>

            <div className="flex justify-center mb-5">
              <button
                type="button"
                onClick={() => {
                  setError("");
                  setNewPhoneInput(activePhone);
                  setStep("edit_phone");
                }}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-700 hover:text-brand-900 underline underline-offset-2"
              >
                <PencilSimple weight="bold" className="h-3 w-3" />
                <span>Wrong number? Change phone number</span>
              </button>
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-[12px] border border-rose-200 bg-rose-50 px-3.5 py-2.5 mb-4">
                <Warning className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" weight="fill" />
                <p className="text-xs text-rose-700 font-medium">{error}</p>
              </div>
            )}

            {!otpSent ? (
              <div className="space-y-3">
                <p className="text-[10px] text-stone-500 text-center">
                  The code will be delivered via WhatsApp.
                </p>
                <button
                  type="button"
                  onClick={handleSendOtp}
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2 rounded-full bg-brand-700 py-3 text-xs font-semibold text-white hover:bg-brand-800 disabled:opacity-40 active:scale-[0.98] transition-all"
                >
                  <span>{loading ? "Sending..." : "Send OTP via WhatsApp"}</span>
                  <ArrowRight weight="bold" className="h-4 w-4" />
                </button>
                <div className="text-center text-xs text-stone-500 pt-3 border-t border-stone-100">
                  <button
                    type="button"
                    onClick={onClose}
                    className="text-brand-700 hover:underline font-medium"
                  >
                    I&apos;ll do this later
                  </button>
                </div>
              </div>
            ) : (
              <>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="flex justify-center">
                    <OtpInput
                      value={code}
                      onChange={(v) => {
                        setCode(v);
                        if (error) setError("");
                      }}
                      error={Boolean(error)}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading || code.length < 6}
                    className="w-full flex items-center justify-center gap-2 rounded-full bg-[#1d1d1f] py-3 text-xs font-semibold text-white hover:bg-black disabled:opacity-40 active:scale-[0.98] transition-all"
                  >
                    <span>{loading ? "Verifying..." : "Verify Phone"}</span>
                    <ArrowRight weight="bold" className="h-4 w-4" />
                  </button>
                </form>

                <div className="flex items-center justify-between text-[11px] text-stone-500 mt-3">
                  {!resendEnabled ? (
                    <span>Resend code in {resendSeconds}s</span>
                  ) : (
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

                <div className="text-center text-xs text-stone-500 pt-3 mt-3 border-t border-stone-100">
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
          </>
        ) : (
          <div className="flex flex-col items-center gap-3 text-center py-4">
            <div className="h-12 w-12 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600">
              <CheckCircle weight="fill" className="h-6 w-6" />
            </div>
            <h4 className="text-sm font-semibold text-stone-900">Phone Verified!</h4>
            <p className="text-xs text-stone-500">
              Your phone number{" "}
              <strong className="text-stone-800 font-mono">{formattedPhone}</strong> is now verified. You can continue using your account.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
