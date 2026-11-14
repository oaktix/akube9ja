"use client";

import { useState } from "react";
import {
  EnvelopeSimple,
  LockKey,
  X,
  ArrowRight,
  CheckCircle,
  Warning,
} from "@phosphor-icons/react";
import { isSupabaseConfigured } from "@/lib/supabase/data";
import { createClient } from "@/lib/supabase/client";

interface ForgotPasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialEmail?: string;
}

export function ForgotPasswordModal({
  isOpen,
  onClose,
  initialEmail = "",
}: ForgotPasswordModalProps) {
  const [email, setEmail] = useState(initialEmail);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !cleanEmail.includes("@")) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }

    setIsLoading(true);
    setErrorMessage("");

    try {
      if (isSupabaseConfigured()) {
        const supabase = createClient();
        const origin =
          typeof window !== "undefined"
            ? window.location.origin
            : "https://akube9ja.com";

        const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
          redirectTo: `${origin}/dashboard/settings/security`,
        });

        if (error) {
          // If Supabase rate-limits or throws error, we still show success to prevent email enumeration,
          // unless it's a critical configuration issue
          console.warn("Supabase password reset warning:", error.message);
        }
      }

      // Try sending email notification via Delivrie endpoint if available
      try {
        await fetch("/api/email/send", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            to: cleanEmail,
            subject: "Reset your Akube9ja Password",
            text: `A password reset was requested for your Akube9ja account. If this was you, please follow the instructions to securely reset your password.`,
          }),
        });
      } catch (e) {
        // Non-fatal
      }

      setIsSubmitted(true);
    } catch (err: any) {
      setErrorMessage(
        err?.message || "Failed to process password recovery. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetAndClose = () => {
    setIsSubmitted(false);
    setErrorMessage("");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
        onClick={handleResetAndClose}
      />

      {/* Modal Card */}
      <div className="relative z-10 w-full max-w-md rounded-[22px] border border-stone-200 bg-white p-6 sm:p-8 shadow-2xl space-y-6">
        {/* Close Button */}
        <button
          type="button"
          onClick={handleResetAndClose}
          className="absolute right-5 top-5 rounded-full p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700 transition-colors"
          aria-label="Close dialog"
        >
          <X className="h-5 w-5" weight="bold" />
        </button>

        {!isSubmitted ? (
          <>
            {/* Header */}
            <div className="space-y-2 pr-6">
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-brand-50 text-brand-700 border border-brand-100">
                <LockKey className="h-5 w-5" weight="bold" />
              </div>
              <h3 className="text-xl font-semibold tracking-tight text-stone-900">
                Reset Your Password
              </h3>
              <p className="text-xs text-stone-500 leading-relaxed">
                Enter your verified email address and we will dispatch a secure
                password recovery link directly to your inbox.
              </p>
            </div>

            {errorMessage && (
              <div className="flex items-start gap-2 rounded-[12px] border border-rose-200 bg-rose-50 px-3.5 py-2.5">
                <Warning
                  className="h-4 w-4 text-rose-500 shrink-0 mt-0.5"
                  weight="fill"
                />
                <p className="text-xs text-rose-700 font-medium">{errorMessage}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-medium uppercase tracking-wider text-stone-500 block mb-1">
                  Email Address
                </label>
                <div className="relative flex items-center">
                  <EnvelopeSimple
                    weight="bold"
                    className="absolute left-3.5 h-4 w-4 text-stone-400"
                  />
                  <input
                    type="email"
                    required
                    autoFocus
                    autoComplete="email"
                    placeholder="name@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-full border border-stone-200 bg-stone-50 py-2.5 pl-10 pr-4 text-xs text-stone-900 focus:border-brand-700 focus:bg-white focus:outline-none transition-colors"
                  />
                </div>
              </div>

              <div className="pt-2 flex flex-col gap-2">
                <button
                  type="submit"
                  disabled={isLoading || !email}
                  className="w-full flex items-center justify-center gap-2 rounded-full bg-[#1d1d1f] py-3 text-xs font-semibold text-white hover:bg-black disabled:opacity-50 active:scale-[0.98] transition-all"
                >
                  <span>
                    {isLoading ? "Sending Link..." : "Send Password Reset Link"}
                  </span>
                  <ArrowRight weight="bold" className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleResetAndClose}
                  className="w-full rounded-full border border-stone-200 py-2.5 text-xs font-medium text-stone-600 hover:bg-stone-50 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </>
        ) : (
          <div className="text-center space-y-5 py-2">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 border border-emerald-100">
              <CheckCircle className="h-7 w-7" weight="fill" />
            </div>

            <div className="space-y-1.5">
              <h3 className="text-xl font-semibold tracking-tight text-stone-900">
                Check Your Email
              </h3>
              <p className="text-xs text-stone-500 leading-relaxed max-w-sm mx-auto">
                We have dispatched a password recovery link to{" "}
                <strong className="text-stone-800 font-semibold">{email}</strong>.
                Follow the instructions in the email to set a new password.
              </p>
            </div>

            <div className="rounded-[14px] bg-stone-50 border border-stone-100 p-3 text-[11px] text-stone-500 leading-relaxed text-left">
              Did not receive the email? Check your spam folder or wait 60 seconds
              before requesting another link.
            </div>

            <button
              type="button"
              onClick={handleResetAndClose}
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

