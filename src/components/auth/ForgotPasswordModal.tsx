"use client";

import { useState } from "react";
import {
  LockKey,
  Phone,
  X,
  ArrowRight,
  CheckCircle,
  Warning,
} from "@phosphor-icons/react";
import { formatPhoneToE164 } from "@/lib/rimbra";

interface ForgotPasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialPhone?: string;
}

export function ForgotPasswordModal({
  isOpen,
  onClose,
  initialPhone = "",
}: ForgotPasswordModalProps) {
  const [step, setStep] = useState<"phone" | "otp" | "password" | "success">("phone");
  const [phone, setPhone] = useState(initialPhone);
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [resendSeconds, setResendSeconds] = useState(30);
  const [resendEnabled, setResendEnabled] = useState(false);

  const formattedPhone = formatPhoneToE164(phone) || phone;

  if (!isOpen) return null;

  const handleSendPhoneOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");

    if (!/^[0-9]{10,11}$/.test(formattedPhone.replace(/\s/g, "")) || !formattedPhone.startsWith("+234")) {
      setErrorMessage("Enter a valid Nigerian phone number (10–11 digits).");
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/send-phone-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: formattedPhone }),
      });
      const data = await res.json();
      setIsLoading(false);

      if (!res.ok || !data.success) {
        setErrorMessage(data.error || "Failed to send verification code.");
        return;
      }

      setStep("otp");
      setResendEnabled(false);
      setResendSeconds(30);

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
    } catch {
      setIsLoading(false);
      setErrorMessage("Failed to send verification code.");
    }
  };

  const handleResendOtp = async () => {
    setErrorMessage("");
    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/send-phone-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: formattedPhone }),
      });
      const data = await res.json();
      setIsLoading(false);
      if (!res.ok || !data.success) {
        setErrorMessage(data.error || "Failed to resend code.");
        return;
      }
      setResendEnabled(false);
      setResendSeconds(30);
    } catch {
      setIsLoading(false);
      setErrorMessage("Failed to resend code.");
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");

    if (!/^\d{6}$/.test(code.trim())) {
      setErrorMessage("Please enter a valid 6-digit code.");
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/verify-phone-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: formattedPhone, code: code.trim() }),
      });
      const data = await res.json();
      setIsLoading(false);

      if (!res.ok || !data.success) {
        setErrorMessage(data.error || "Invalid or expired verification code.");
        return;
      }

      setStep("password");
    } catch {
      setIsLoading(false);
      setErrorMessage("Verification failed. Please try again.");
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");

    if (newPassword.length < 8) {
      setErrorMessage("Password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMessage("Passwords do not match.");
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: formattedPhone,
          code: code.trim(),
          newPassword,
        }),
      });
      const data = await res.json();
      setIsLoading(false);

      if (!res.ok || !data.success) {
        setErrorMessage(data.error || "Failed to reset password.");
        return;
      }

      setStep("success");
    } catch {
      setIsLoading(false);
      setErrorMessage("Failed to reset password. Please try again.");
    }
  };

  const handleClose = () => {
    setStep("phone");
    setErrorMessage("");
    setCode("");
    setNewPassword("");
    setConfirmPassword("");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
        onClick={handleClose}
      />

      <div className="relative z-10 w-full max-w-md rounded-[22px] border border-stone-200 bg-white p-6 sm:p-8 shadow-2xl space-y-6">
        <button
          type="button"
          onClick={handleClose}
          className="absolute right-5 top-5 rounded-full p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700 transition-colors"
          aria-label="Close dialog"
        >
          <X className="h-5 w-5" weight="bold" />
        </button>

        {/* Step 1: Phone number */}
        {step === "phone" && (
          <>
            <div className="space-y-2 pr-6">
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-brand-50 text-brand-700 border border-brand-100">
                <Phone className="h-5 w-5" weight="bold" />
              </div>
              <h3 className="text-xl font-semibold tracking-tight text-stone-900">
                Reset Your Password
              </h3>
              <p className="text-xs text-stone-500 leading-relaxed">
                Enter your registered phone number. We&apos;ll send a 6-digit verification code via WhatsApp.
              </p>
            </div>

            {errorMessage && (
              <div className="flex items-start gap-2 rounded-[12px] border border-rose-200 bg-rose-50 px-3.5 py-2.5">
                <Warning className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" weight="fill" />
                <p className="text-xs text-rose-700 font-medium">{errorMessage}</p>
              </div>
            )}

            <form onSubmit={handleSendPhoneOtp} className="space-y-4">
              <div>
                <label className="text-xs font-medium uppercase tracking-wider text-stone-500 block mb-1">
                  Phone Number
                </label>
                <div className="relative flex items-center">
                  <Phone weight="bold" className="absolute left-3.5 h-4 w-4 text-stone-400" />
                  <input
                    type="tel"
                    required
                    autoFocus
                    autoComplete="tel"
                    placeholder="08012345678"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full rounded-full border border-stone-200 bg-stone-50 py-2.5 pl-10 pr-4 text-xs text-stone-900 focus:border-brand-700 focus:bg-white focus:outline-none transition-colors"
                  />
                </div>
              </div>

              <div className="pt-2 flex flex-col gap-2">
                <button
                  type="submit"
                  disabled={isLoading || !phone}
                  className="w-full flex items-center justify-center gap-2 rounded-full bg-[#1d1d1f] py-3 text-xs font-semibold text-white hover:bg-black disabled:opacity-50 active:scale-[0.98] transition-all"
                >
                  <span>{isLoading ? "Sending Code..." : "Send Verification Code"}</span>
                  <ArrowRight weight="bold" className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  className="w-full rounded-full border border-stone-200 py-2.5 text-xs font-medium text-stone-600 hover:bg-stone-50 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </>
        )}

        {/* Step 2: OTP verification */}
        {step === "otp" && (
          <>
            <div className="space-y-2 pr-6">
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-brand-50 text-brand-700 border border-brand-100">
                <LockKey className="h-5 w-5" weight="bold" />
              </div>
              <h3 className="text-xl font-semibold tracking-tight text-stone-900">
                Enter Verification Code
              </h3>
              <p className="text-xs text-stone-500 leading-relaxed">
                A 6-digit code has been sent to <strong>{formattedPhone}</strong> via WhatsApp.
              </p>
            </div>

            {errorMessage && (
              <div className="flex items-start gap-2 rounded-[12px] border border-rose-200 bg-rose-50 px-3.5 py-2.5">
                <Warning className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" weight="fill" />
                <p className="text-xs text-rose-700 font-medium">{errorMessage}</p>
              </div>
            )}

            <form onSubmit={handleVerifyOtp} className="space-y-4">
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

              <div className="pt-2 flex flex-col gap-2">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full flex items-center justify-center gap-2 rounded-full bg-[#1d1d1f] py-3 text-xs font-semibold text-white hover:bg-black disabled:opacity-50 active:scale-[0.98] transition-all"
                >
                  <span>{isLoading ? "Verifying..." : "Verify Code"}</span>
                  <ArrowRight weight="bold" className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setStep("phone")}
                  className="w-full rounded-full border border-stone-200 py-2.5 text-xs font-medium text-stone-600 hover:bg-stone-50 transition-colors"
                >
                  Change Phone Number
                </button>
              </div>

              <div className="flex items-center justify-between text-[11px] text-stone-500 mt-2">
                {!resendEnabled && (
                  <span>Resend code in {resendSeconds}s</span>
                )}
                {resendEnabled && (
                  <button
                    type="button"
                    onClick={handleResendOtp}
                    disabled={isLoading}
                    className="text-xs font-semibold text-brand-700 hover:text-brand-900 underline hover:no-underline disabled:opacity-50"
                  >
                    Resend code
                  </button>
                )}
              </div>
            </form>
          </>
        )}

        {/* Step 3: New password */}
        {step === "password" && (
          <>
            <div className="space-y-2 pr-6">
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-brand-50 text-brand-700 border border-brand-100">
                <LockKey className="h-5 w-5" weight="bold" />
              </div>
              <h3 className="text-xl font-semibold tracking-tight text-stone-900">
                Create New Password
              </h3>
              <p className="text-xs text-stone-500 leading-relaxed">
                Your phone has been verified. Set a new password for your Akube9ja account.
              </p>
            </div>

            {errorMessage && (
              <div className="flex items-start gap-2 rounded-[12px] border border-rose-200 bg-rose-50 px-3.5 py-2.5">
                <Warning className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" weight="fill" />
                <p className="text-xs text-rose-700 font-medium">{errorMessage}</p>
              </div>
            )}

            <form onSubmit={handleResetPassword} className="space-y-4">
              <div>
                <label className="text-xs font-medium uppercase tracking-wider text-stone-500 block mb-1">
                  New Password
                </label>
                <div className="relative flex items-center">
                  <LockKey weight="bold" className="absolute left-3.5 h-4 w-4 text-stone-400" />
                  <input
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    placeholder="••••••••"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full rounded-full border border-stone-200 bg-stone-50 py-2.5 pl-10 pr-4 text-xs text-stone-900 focus:border-brand-700 focus:bg-white focus:outline-none transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-medium uppercase tracking-wider text-stone-500 block mb-1">
                  Confirm Password
                </label>
                <div className="relative flex items-center">
                  <LockKey weight="bold" className="absolute left-3.5 h-4 w-4 text-stone-400" />
                  <input
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    placeholder="••••••••"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full rounded-full border border-stone-200 bg-stone-50 py-2.5 pl-10 pr-4 text-xs text-stone-900 focus:border-brand-700 focus:bg-white focus:outline-none transition-colors"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full flex items-center justify-center gap-2 rounded-full bg-brand-500 hover:bg-brand-600 py-3 text-xs font-medium text-white shadow-xs disabled:opacity-50 active:scale-[0.96] transition-all"
              >
                <span>{isLoading ? "Resetting Password..." : "Reset Password"}</span>
                <ArrowRight weight="bold" className="h-4 w-4" />
              </button>
            </form>
          </>
        )}

        {/* Step 4: Success */}
        {step === "success" && (
          <div className="text-center space-y-5 py-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 border border-emerald-100">
              <CheckCircle className="h-7 w-7" weight="fill" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-xl font-semibold tracking-tight text-stone-900">
                Password Reset
              </h3>
              <p className="text-xs text-stone-500 leading-relaxed max-w-sm mx-auto">
                Your password has been reset successfully. You can now sign in with your new password.
              </p>
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="w-full rounded-full bg-[#1d1d1f] py-3 text-xs font-semibold text-white hover:bg-black active:scale-[0.98] transition-all"
            >
              Return to Sign In
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
