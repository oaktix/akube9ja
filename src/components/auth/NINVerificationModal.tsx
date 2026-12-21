"use client";

import { useState, useEffect, useRef } from "react";
import gsap from "gsap";
import {
  Shield,
  Warning,
  ArrowRight,
  ArrowLeft,
  X,
  CheckCircle,
  User,
  CalendarBlank,
  Lock,
} from "@phosphor-icons/react";
import { useAuth } from "@/context/AuthContext";

interface NINVerificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onVerified?: () => void;
}

interface NinRecordData {
  firstName: string;
  middleName: string;
  lastName: string;
  fullName: string;
  dateOfBirth: string;
  gender?: string;
  telephoneNo?: string;
}

export function NINVerificationModal({
  isOpen,
  onClose,
  onVerified,
}: NINVerificationModalProps) {
  const { user, updateProfile, refreshProfile } = useAuth();
  const [nin, setNin] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<"nin" | "confirm" | "verified">("nin");
  const [record, setRecord] = useState<NinRecordData | null>(null);
  const modalCardRef = useRef<HTMLDivElement>(null);
  const stepContentRef = useRef<HTMLDivElement>(null);
  const prevStepRef = useRef<"nin" | "confirm" | "verified">("nin");

  useEffect(() => {
    if (isOpen && modalCardRef.current) {
      gsap.fromTo(
        modalCardRef.current,
        { opacity: 0, scale: 0.94, y: 10 },
        { opacity: 1, scale: 1, y: 0, duration: 0.28, ease: "back.out(1.4)" }
      );
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !stepContentRef.current) return;
    const order = { nin: 0, confirm: 1, verified: 2 };
    const prevOrder = order[prevStepRef.current];
    const nextOrder = order[step];
    if (prevOrder === nextOrder) return;
    const dir = nextOrder > prevOrder ? 1 : -1;
    prevStepRef.current = step;
    gsap.fromTo(
      stepContentRef.current,
      { opacity: 0, x: dir * 24 },
      { opacity: 1, x: 0, duration: 0.3, ease: "power2.out" }
    );
  }, [step, isOpen]);

  useEffect(() => {
    if (isOpen) {
      setError("");
      setStep("nin");
      setRecord(null);
      setNin("");
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // Step 1: Look up NIN record and retrieve Legal Name + Date of Birth
  const handleLookupNin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const cleanNin = nin.trim();
    if (!/^\d{11}$/.test(cleanNin)) {
      setError("NIN must be exactly 11 digits.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/kyc/verify-nin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nin: cleanNin,
          pullFromRecord: true,
        }),
      });
      const data = await res.json();

      if (!res.ok || !data.success || !data.verified || !data.data) {
        setError(data.error || "Unable to verify NIN. Please check the 11-digit number and try again.");
        return;
      }

      const d = data.data;
      const resolvedFullName =
        d.fullName ||
        [d.firstName, d.middleName, d.lastName].filter(Boolean).join(" ").trim();

      if (!resolvedFullName) {
        setError("NIN record returned without a legal name. Please contact support or try again.");
        return;
      }

      setRecord({
        firstName: d.firstName || "",
        middleName: d.middleName || "",
        lastName: d.lastName || "",
        fullName: resolvedFullName,
        dateOfBirth: d.dateOfBirth || "",
        gender: d.gender || "",
        telephoneNo: d.telephoneNo || "",
      });
      setStep("confirm");
    } catch {
      setError("NIN verification service error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Persist retrieved Legal Name, DOB, and is_nin_verified = true to Supabase & AuthContext
  const handleConfirmAndSave = async () => {
    if (!record) return;
    setError("");

    if (!user?.id) {
      setError("Please sign in to save your NIN verification.");
      return;
    }

    setLoading(true);
    try {
      const profileRes = await fetch("/api/profile/update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user.id,
          name: record.fullName,
          dateOfBirth: record.dateOfBirth,
          isNinVerified: true,
          fromNinVerification: true,
        }),
      });
      const profileData = await profileRes.json();

      if (!profileRes.ok || !profileData.success) {
        setError(profileData.error || "Failed to save NIN verification to your profile.");
        return;
      }

      updateProfile({
        name: record.fullName,
        dateOfBirth: record.dateOfBirth,
        isNinVerified: true,
      });

      await refreshProfile();
      onVerified?.();
      setStep("verified");
      setTimeout(() => onClose(), 1400);
    } catch {
      setError("Network error while saving verification. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm">
      <div ref={modalCardRef} className="relative w-full max-w-md rounded-[22px] border border-stone-200 bg-white p-6 shadow-2xl overflow-hidden">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close NIN verification modal"
          className="absolute right-4 top-4 rounded-full p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700 transition-colors"
        >
          <X weight="bold" className="h-4 w-4" />
        </button>

        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-brand-50 text-brand-700 mb-4">
          <Shield className="h-6 w-6" />
        </div>

        <div ref={stepContentRef}>
        {step === "verified" ? (
          <div className="flex flex-col items-center gap-3 text-center py-4">
            <div className="h-12 w-12 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600">
              <CheckCircle weight="fill" className="h-6 w-6" />
            </div>
            <h4 className="text-sm font-semibold text-stone-900">NIN Verified!</h4>
            <p className="text-xs text-stone-500 max-w-xs">
              Your National ID is verified. Legal name{" "}
              <strong className="text-stone-800">{record?.fullName}</strong>
              {record?.dateOfBirth ? (
                <>
                  {" "}
                  and date of birth <strong className="text-stone-800">{record.dateOfBirth}</strong>
                </>
              ) : null}{" "}
              have been saved to your profile.
            </p>
          </div>
        ) : step === "confirm" && record ? (
          <div className="space-y-4">
            <div className="text-center">
              <h3 className="text-base font-semibold text-stone-900 mb-1">
                NIN Record Found
              </h3>
              <p className="text-xs text-stone-500">
                Confirm the legal name and date of birth retrieved from your NIMC record to complete verification.
              </p>
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-[12px] border border-rose-200 bg-rose-50 px-3.5 py-2.5">
                <Warning className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" weight="fill" />
                <p className="text-xs text-rose-700 font-medium">{error}</p>
              </div>
            )}

            <div className="rounded-[16px] border border-emerald-200 bg-emerald-50/50 p-4 space-y-3">
              <div className="flex items-start gap-2.5">
                <User weight="bold" className="h-4 w-4 text-emerald-700 mt-0.5 shrink-0" />
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-800">
                    Full Legal Name (from NIN)
                  </div>
                  <div className="text-sm font-semibold text-stone-900 mt-0.5">
                    {record.fullName}
                  </div>
                </div>
              </div>

              <div className="border-t border-emerald-200/70 pt-3 flex items-start gap-2.5">
                <CalendarBlank weight="bold" className="h-4 w-4 text-emerald-700 mt-0.5 shrink-0" />
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-800">
                    Date of Birth (from NIN)
                  </div>
                  <div className="text-sm font-semibold text-stone-900 mt-0.5 font-mono">
                    {record.dateOfBirth || "Not returned"}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2 rounded-[12px] border border-stone-200 bg-stone-50 px-3 py-2.5">
              <Lock className="h-3.5 w-3.5 text-stone-500 shrink-0 mt-0.5" />
              <p className="text-[11px] text-stone-500 leading-relaxed">
                Confirming updates your profile&apos;s legal name and date of birth to match NIMC records. Your verified name becomes locked for escrow &amp; BVN safety.
              </p>
            </div>

            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={handleConfirmAndSave}
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 rounded-full bg-brand-700 py-3 text-xs font-semibold text-white hover:bg-brand-800 disabled:opacity-40 active:scale-[0.98] transition-all"
              >
                <span>{loading ? "Saving Verification..." : "Confirm & Complete Verification"}</span>
                <CheckCircle weight="bold" className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setError("");
                  setStep("nin");
                }}
                disabled={loading}
                className="w-full flex items-center justify-center gap-1.5 rounded-full border border-stone-200 bg-white py-2.5 text-xs font-medium text-stone-600 hover:bg-stone-50 active:scale-[0.98] transition-all"
              >
                <ArrowLeft weight="bold" className="h-3.5 w-3.5" />
                <span>Use a Different NIN</span>
              </button>
            </div>
          </div>
        ) : (
          <>
            <h3 className="text-base font-semibold text-stone-900 text-center mb-1">
              Verify Your National ID (NIN)
            </h3>
            <p className="text-xs text-stone-500 text-center mb-5">
              Enter your 11-digit NIN. Your legal name and date of birth will be fetched directly from your official NIMC record.
            </p>

            {error && (
              <div className="flex items-start gap-2 rounded-[12px] border border-rose-200 bg-rose-50 px-3.5 py-2.5 mb-4">
                <Warning className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" weight="fill" />
                <p className="text-xs text-rose-700 font-medium">{error}</p>
              </div>
            )}

            <form onSubmit={handleLookupNin} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-stone-500 block">
                  11-Digit NIN Number
                </label>
                <div className="relative flex items-center">
                  <Shield weight="bold" className="absolute left-3.5 h-4 w-4 text-stone-400" />
                  <input
                    type="tel"
                    inputMode="numeric"
                    required
                    maxLength={11}
                    autoComplete="national-id"
                    placeholder="00000000000"
                    value={nin}
                    onChange={(e) => {
                      setNin(e.target.value.replace(/\D/g, ""));
                      setError("");
                    }}
                    className="w-full rounded-full border border-stone-200 bg-stone-50 py-2.5 pl-10 pr-4 font-mono tracking-widest text-xs text-stone-900 focus:border-brand-700 focus:bg-white focus:outline-none transition-colors"
                  />
                </div>
                <p className="text-[10px] text-stone-400 text-center">
                  Dial *346# on your registered SIM to retrieve your NIN.
                </p>
              </div>

              <button
                type="submit"
                disabled={loading || nin.length !== 11}
                className="w-full flex items-center justify-center gap-2 rounded-full bg-brand-700 py-3 text-xs font-semibold text-white hover:bg-brand-800 disabled:opacity-40 active:scale-[0.98] transition-all"
              >
                <span>{loading ? "Looking up NIN record..." : "Fetch & Verify NIN"}</span>
                <ArrowRight weight="bold" className="h-4 w-4" />
              </button>
            </form>

            <div className="text-center text-xs text-stone-500 pt-3 mt-4 border-t border-stone-100">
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
    </div>
  );
}
