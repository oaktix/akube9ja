"use client";

import { useState } from "react";
import { Shield, Warning, ArrowRight, X, CheckCircle, User, Pencil } from "@phosphor-icons/react";
import { useAuth } from "@/context/AuthContext";

interface NINVerificationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function NINVerificationModal({
  isOpen,
  onClose,
}: NINVerificationModalProps) {
  const { user, updateProfile } = useAuth();
  const [nin, setNin] = useState("");
  const [name, setName] = useState(user?.name || "");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<"nin" | "name-fix" | "verified">("nin");

  if (!isOpen) return null;

  const handleVerifyNin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!/^\d{11}$/.test(nin.trim())) {
      setError("NIN must be exactly 11 digits.");
      return;
    }

    if (!name.trim()) {
      setError("Please enter your full name.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/kyc/verify-nin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nin: nin.trim(), name: name.trim() }),
      });
      const data = await res.json();
      setLoading(false);

      if (!res.ok || !data.success || !data.verified) {
        setError(data.error || "NIN verification failed. Please check your NIN and name.");
        return;
      }

      const dateOfBirth = data.data?.dateOfBirth || "";

      if (user?.id) {
        try {
          const profileRes = await fetch("/api/profile/update", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              dateOfBirth,
              isNinVerified: true,
            }),
          });
          await profileRes.json();
        } catch (err) {
          console.warn("Failed to sync NIN verification to profile:", err);
        }
      }
      updateProfile({ isNinVerified: true, dateOfBirth });
      setStep("verified");
      setTimeout(() => onClose(), 1200);
    } catch {
      setLoading(false);
      setError("NIN verification service error. Please try again.");
    }
  };

  const handleFixName = () => {
    setError("");
    setStep("name-fix");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-[22px] border border-stone-200 bg-white p-6 shadow-2xl animate-in fade-in zoom-in-95">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-50 text-brand-700 mb-4">
          <Shield className="h-6 w-6" />
        </div>

        {step === "verified" ? (
          <div className="flex flex-col items-center gap-3 text-center py-4">
            <div className="h-12 w-12 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600">
              <CheckCircle weight="fill" className="h-6 w-6" />
            </div>
            <h4 className="text-sm font-semibold text-stone-900">NIN Verified!</h4>
            <p className="text-xs text-stone-500">
              Your National ID is now verified. You can continue using your account.
            </p>
          </div>
        ) : (
          <>
            <h3 className="text-base font-semibold text-stone-900 text-center mb-1">
              Verify Your National ID (NIN)
            </h3>
            <p className="text-xs text-stone-500 text-center mb-6">
              Enter your 11-digit National Identification Number and full name. We will verify it
              against your registered records via our identity verification service.
            </p>

            {error && (
              <div className="flex items-start gap-2 rounded-[12px] border border-rose-200 bg-rose-50 px-3.5 py-2.5 mb-4">
                <Warning className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" weight="fill" />
                <p className="text-xs text-rose-700 font-medium">{error}</p>
                {error.toLowerCase().includes("name") && (
                  <button
                    type="button"
                    onClick={handleFixName}
                    className="mt-2 inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition-colors"
                  >
                    <Pencil className="h-3 w-3" />
                    <span>Fix Name</span>
                  </button>
                )}
              </div>
            )}

            {step === "nin" && (
              <form onSubmit={handleVerifyNin} className="space-y-4">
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
                  <span>{loading ? "Verifying NIN..." : "Verify NIN"}</span>
                  <ArrowRight weight="bold" className="h-4 w-4" />
                </button>
              </form>
            )}

            {step === "name-fix" && (
              <form onSubmit={handleVerifyNin} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-stone-700">Full Name (as on NIN record)</label>
                  <div className="relative">
                    <User className="absolute left-3.5 h-4 w-4 text-stone-400" />
                    <input
                      type="text"
                      required
                      autoComplete="name"
                      placeholder="e.g. Adeoluwa Oluwaseun"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full rounded-full border border-stone-200 bg-stone-50 py-2.5 pl-10 pr-4 text-xs text-stone-900 focus:border-brand-700 focus:bg-white focus:outline-none transition-colors"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-stone-700">NIN Number (11 digits)</label>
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
                </div>

                <button
                  type="submit"
                  disabled={loading || nin.length !== 11 || !name.trim()}
                  className="w-full flex items-center justify-center gap-2 rounded-full bg-brand-700 py-3 text-xs font-semibold text-white hover:bg-brand-800 disabled:opacity-40 active:scale-[0.98] transition-all"
                >
                  <span>{loading ? "Verifying..." : "Verify Name & NIN"}</span>
                  <ArrowRight weight="bold" className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setStep("nin")}
                  className="w-full flex items-center justify-center gap-2 rounded-full border border-stone-200 bg-white py-3 text-xs font-semibold text-stone-600 hover:bg-stone-50 active:scale-[0.98] transition-all"
                >
                  <ArrowRight weight="bold" className="h-4 w-4" rotate="-180" />
                  <span>Back to NIN Entry</span>
                </button>
              </form>
            )}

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
      </div>
    </div>
  );
}
