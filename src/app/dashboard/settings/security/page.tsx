"use client";

import { useState } from "react";
import {
  Key,
  ShieldCheck,
  CheckCircle,
  Warning,
  Lock,
  DeviceMobile,
  Phone,
  Shield,
  ArrowRight,
  X,
  ArrowsClockwise,
} from "@phosphor-icons/react";
import { useAuth } from "@/context/AuthContext";
import { createClient } from "@/lib/supabase/client";
import { updateLiveProfile } from "@/lib/supabase/data";

export default function SecuritySettingsPage() {
  const { user, isNinVerified, isBvnVerified, updateProfile } = useAuth();

  // Password state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordStatus, setPasswordStatus] = useState<"idle" | "saving" | "success" | "error">("idle");
  const [passwordError, setPasswordError] = useState("");

  // Wallet PIN state
  const [currentPin, setCurrentPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [pinStatus, setPinStatus] = useState<"idle" | "saving" | "success" | "error">("idle");
  const [pinError, setPinError] = useState("");

  // NIN verification state
  const [ninNumber, setNinNumber] = useState("");
  const [isVerifyingNin, setIsVerifyingNin] = useState(false);
  const [ninError, setNinError] = useState("");

  // BVN verification state
  const [bvnNumber, setBvnNumber] = useState("");
  const [bvnDob, setBvnDob] = useState("");
  const [isVerifyingBvn, setIsVerifyingBvn] = useState(false);
  const [bvnError, setBvnError] = useState("");

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError("");

    if (!currentPassword) {
      setPasswordError("Please enter your current account password.");
      return;
    }
    if (newPassword.length < 6) {
      setPasswordError("New password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("New passwords do not match.");
      return;
    }

    setPasswordStatus("saving");

    try {
      const client = createClient();
      const { error } = await client.auth.updateUser({
        password: newPassword,
      });
      if (error) throw error;

      setPasswordStatus("success");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setTimeout(() => setPasswordStatus("idle"), 3000);
    } catch (err: any) {
      setPasswordStatus("error");
      setPasswordError(err.message || "Failed to update password.");
    }
  };

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError("");

    if (!/^\d{4}$/.test(newPin)) {
      setPinError("Wallet PIN must be exactly 4 digits.");
      return;
    }
    if (newPin !== confirmPin) {
      setPinError("PIN confirmation does not match.");
      return;
    }

    setPinStatus("saving");

    try {
      if (user?.id) {
        const res = await updateLiveProfile(user.id, { walletPin: newPin });
        if (!res.success && res.error) throw new Error(res.error);
      }
      setPinStatus("success");
      setCurrentPin("");
      setNewPin("");
      setConfirmPin("");
      setTimeout(() => setPinStatus("idle"), 3000);
    } catch (err: any) {
      setPinStatus("error");
      setPinError(err.message || "Failed to update Wallet PIN.");
    }
  };

  // ── NIN Verification ──
  const handleVerifyNin = async (e: React.FormEvent) => {
    e.preventDefault();
    setNinError("");

    if (!/^\d{11}$/.test(ninNumber.trim())) {
      setNinError("NIN must be exactly 11 digits.");
      return;
    }

    setIsVerifyingNin(true);
    try {
      const res = await fetch("/api/kyc/verify-nin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nin: ninNumber.trim(), name: user?.name || "" }),
      });
      const data = await res.json();

      if (!res.ok || !data.success || !data.verified) {
        setNinError(data.error || "NIN verification failed. Please check your NIN and try again.");
        setIsVerifyingNin(false);
        return;
      }

      if (user?.id) {
        try {
          await updateLiveProfile(user.id, {
            nin: ninNumber.trim(),
            is_nin_verified: true,
          });
        } catch (err) {
          console.warn("Failed to sync NIN to Supabase:", err);
        }
      }
      updateProfile({ isNinVerified: true });
      setNinError("");
    } catch (err) {
      setNinError("NIN verification service error. Please try again.");
      console.error("NIN verification error:", err);
    } finally {
      setIsVerifyingNin(false);
    }
  };

  // ── BVN Verification ──
  const handleVerifyBvn = async (e: React.FormEvent) => {
    e.preventDefault();
    setBvnError("");

    if (!/^\d{11}$/.test(bvnNumber.trim())) {
      setBvnError("BVN must be exactly 11 digits.");
      return;
    }

    if (!bvnDob.trim()) {
      setBvnError("Date of birth is required for BVN verification.");
      return;
    }

    setIsVerifyingBvn(true);
    try {
      const res = await fetch("/api/kyc/verify-bvn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bvn: bvnNumber.trim(), dateOfBirth: bvnDob.trim(), name: user?.name || "" }),
      });
      const data = await res.json();

      if (!res.ok || !data.success || !data.verified) {
        setBvnError(data.error || "BVN verification failed. Please check your BVN and date of birth.");
        setIsVerifyingBvn(false);
        return;
      }

      if (user?.id) {
        try {
          await updateLiveProfile(user.id, {
            bvn: bvnNumber.trim(),
            is_bvn_verified: true,
          });
        } catch (err) {
          console.warn("Failed to sync BVN to Supabase:", err);
        }
      }
      updateProfile({ isBvnVerified: true });
      setBvnError("");
    } catch (err) {
      setBvnError("BVN verification service error. Please try again.");
      console.error("BVN verification error:", err);
    } finally {
      setIsVerifyingBvn(false);
    }
  };

  return (
    <div className="space-y-10">
      {/* Header */}
      <div>
        <h2 className="text-lg font-semibold text-stone-900">
          Security & Credentials
        </h2>
        <p className="text-xs text-stone-500 mt-0.5">
          Manage your account login credentials, transaction wallet PIN, and government identity verification
        </p>
      </div>

      {/* 4-Digit Wallet PIN Form */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-50 text-brand-700">
            <Lock className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-stone-900">
              4-Digit Transaction Wallet PIN
            </h3>
            <p className="text-xs text-stone-500">
              Required to authorize escrow deposits, releases, and withdrawals
            </p>
          </div>
        </div>

        <form onSubmit={handlePinSubmit} className="rounded-[14px] border border-stone-200 bg-stone-50/50 p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-medium text-stone-700">New 4-Digit PIN</label>
              <input
                type="password"
                maxLength={4}
                placeholder="••••"
                value={newPin}
                onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ""))}
                className="w-full rounded-[14px] border border-stone-300 bg-white px-3.5 py-2.5 text-center text-sm tracking-widest text-stone-900 focus:outline-none focus:border-brand-700 font-mono"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-stone-700">Confirm 4-Digit PIN</label>
              <input
                type="password"
                maxLength={4}
                placeholder="••••"
                value={confirmPin}
                onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ""))}
                className="w-full rounded-[14px] border border-stone-300 bg-white px-3.5 py-2.5 text-center text-sm tracking-widest text-stone-900 focus:outline-none focus:border-brand-700 font-mono"
              />
            </div>
          </div>

          {pinError && (
            <div className="rounded-[12px] bg-red-50 p-3 text-xs text-red-700 border border-red-200">
              {pinError}
            </div>
          )}

          {pinStatus === "success" && (
            <div className="flex items-center gap-2 rounded-[12px] bg-emerald-50 p-3 text-xs text-emerald-800 border border-emerald-200 font-medium">
              <CheckCircle weight="fill" className="h-4 w-4 text-emerald-600" />
              <span>Wallet PIN updated successfully</span>
            </div>
          )}

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={pinStatus === "saving" || newPin.length !== 4 || confirmPin.length !== 4}
              className="rounded-full bg-brand-500 px-6 py-2 text-xs font-medium text-white hover:bg-brand-600 transition-all disabled:opacity-50 active:scale-[0.96]"
            >
              {pinStatus === "saving" ? "Updating PIN..." : "Save Wallet PIN"}
            </button>
          </div>
        </form>
      </section>

      {/* Password Change Form */}
      <section className="space-y-4 pt-4 border-t border-stone-100">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-stone-100 text-stone-700">
            <Key className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-stone-900">
              Account Login Password
            </h3>
            <p className="text-xs text-stone-500">
              Use a unique password with letters, numbers, and symbols
            </p>
          </div>
        </div>

        <form onSubmit={handlePasswordSubmit} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-medium text-stone-700">Current Password</label>
            <input
              type="password"
              placeholder="••••••••"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full max-w-md rounded-[14px] border border-stone-300 bg-white px-3.5 py-2.5 text-xs text-stone-900 focus:outline-none focus:border-brand-700"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl">
            <div className="space-y-1">
              <label className="text-xs font-medium text-stone-700">New Password</label>
              <input
                type="password"
                placeholder="At least 6 characters"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full rounded-[14px] border border-stone-300 bg-white px-3.5 py-2.5 text-xs text-stone-900 focus:outline-none focus:border-brand-700"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-stone-700">Confirm New Password</label>
              <input
                type="password"
                placeholder="Repeat new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full rounded-[14px] border border-stone-300 bg-white px-3.5 py-2.5 text-xs text-stone-900 focus:outline-none focus:border-brand-700"
              />
            </div>
          </div>

          {passwordError && (
            <div className="rounded-[12px] bg-red-50 p-3 text-xs text-red-700 border border-red-200">
              {passwordError}
            </div>
          )}

          {passwordStatus === "success" && (
            <div className="flex items-center gap-2 rounded-[12px] bg-emerald-50 p-3 text-xs text-emerald-800 border border-emerald-200 font-medium">
              <CheckCircle weight="fill" className="h-4 w-4 text-emerald-600" />
              <span>Password updated successfully</span>
            </div>
          )}

          <div className="pt-2">
            <button
              type="submit"
              disabled={passwordStatus === "saving"}
              className="rounded-full bg-stone-900 px-6 py-2 text-xs font-medium text-white hover:bg-stone-800 transition-all disabled:opacity-50 active:scale-[0.96]"
            >
              {passwordStatus === "saving" ? "Updating..." : "Update Password"}
            </button>
          </div>
        </form>
      </section>

      {/* Government Identity Verification (NIN & BVN via Zeeh Africa) */}
      <section className="space-y-4 pt-4 border-t border-stone-100">
        <h3 className="text-sm font-semibold text-stone-900">
          Government Identity Verification
        </h3>
        <p className="text-xs text-stone-500">
          Verify your National ID (NIN) and Bank Verification Number (BVN) via Zeeh Africa to unlock
          full marketplace capabilities including escrow trading and settlements.
        </p>

        {/* NIN Verification Card */}
        <div className="rounded-[18px] border border-stone-200 bg-white p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-50 text-brand-700">
                <Shield className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-stone-900">NIN Verification</h4>
                <p className="text-[10px] text-stone-500">
                  National Identification Number via Zeeh Africa
                </p>
              </div>
            </div>
            <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-medium border ${
              isNinVerified
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : "bg-rose-50 text-rose-700 border-rose-200"
            }`}>
              <ShieldCheck weight="fill" className="h-3 w-3" />
              {isNinVerified ? "Verified" : "Pending"}
            </span>
          </div>

          {!isNinVerified ? (
            <form onSubmit={handleVerifyNin} className="space-y-3">
              <div className="relative">
                <Shield weight="bold" className="absolute left-3.5 h-4 w-4 text-stone-400" />
                <input
                  type="tel"
                  required
                  maxLength={11}
                  placeholder="00000000000"
                  value={ninNumber}
                  onChange={(e) => setNinNumber(e.target.value.replace(/\D/g, ""))}
                  disabled={isVerifyingNin}
                  className={`w-full rounded-[14px] pl-10 pr-4 py-2.5 text-xs text-stone-900 focus:outline-none transition-colors ${
                    isVerifyingNin
                      ? "bg-stone-100 border-stone-200 text-stone-500 cursor-not-allowed"
                      : "bg-white border-stone-300 focus:border-brand-700"
                  }`}
                />
              </div>
              {ninError && (
                <div className="rounded-[12px] bg-rose-50 p-2.5 text-[10px] text-rose-700 border border-rose-200">
                  {ninError}
                </div>
              )}
              <button
                type="submit"
                disabled={isVerifyingNin || ninNumber.length !== 11}
                className="w-full rounded-full bg-brand-600 px-4 py-2 text-xs font-medium text-white hover:bg-brand-700 disabled:opacity-50 transition-all active:scale-[0.96]"
              >
                {isVerifyingNin ? (
                  <>
                    <ArrowsClockwise weight="bold" className="h-3.5 w-3.5 animate-spin" />
                    <span>Verifying NIN...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck weight="bold" className="h-3.5 w-3.5" />
                    <span>Verify NIN via Zeeh</span>
                  </>
                )}
              </button>
            </form>
          ) : (
            <div className="flex items-center gap-2 rounded-[12px] bg-emerald-50 p-3 text-xs text-emerald-800 border border-emerald-200 font-medium">
              <CheckCircle weight="fill" className="h-4 w-4 text-emerald-600" />
              <span>NIN verified via Zeeh Africa. Your identity is confirmed.</span>
            </div>
          )}
        </div>

        {/* BVN Verification Card */}
        <div className="rounded-[18px] border border-stone-200 bg-white p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-50 text-brand-700">
                <Phone className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-stone-900">BVN Verification</h4>
                <p className="text-[10px] text-stone-500">
                  Bank Verification Number via Zeeh Africa
                </p>
              </div>
            </div>
            <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-medium border ${
              isBvnVerified
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : "bg-rose-50 text-rose-700 border-rose-200"
            }`}>
              <ShieldCheck weight="fill" className="h-3 w-3" />
              {isBvnVerified ? "Verified" : "Pending"}
            </span>
          </div>

          {!isBvnVerified ? (
            <form onSubmit={handleVerifyBvn} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="relative">
                  <Phone weight="bold" className="absolute left-3.5 h-4 w-4 text-stone-400" />
                  <input
                    type="tel"
                    required
                    maxLength={11}
                    placeholder="00000000000"
                    value={bvnNumber}
                    onChange={(e) => setBvnNumber(e.target.value.replace(/\D/g, ""))}
                    disabled={isVerifyingBvn}
                    className={`w-full rounded-[14px] pl-10 pr-4 py-2.5 text-xs text-stone-900 focus:outline-none transition-colors ${
                      isVerifyingBvn
                        ? "bg-stone-100 border-stone-200 text-stone-500 cursor-not-allowed"
                        : "bg-white border-stone-300 focus:border-brand-700"
                    }`}
                  />
                </div>
                <div className="relative">
                  <X weight="bold" className="absolute left-3.5 h-4 w-4 text-stone-400" />
                  <input
                    type="date"
                    required
                    placeholder="YYYY-MM-DD"
                    value={bvnDob}
                    onChange={(e) => setBvnDob(e.target.value)}
                    disabled={isVerifyingBvn}
                    className={`w-full rounded-[14px] pl-10 pr-4 py-2.5 text-xs text-stone-900 focus:outline-none transition-colors ${
                      isVerifyingBvn
                        ? "bg-stone-100 border-stone-200 text-stone-500 cursor-not-allowed"
                        : "bg-white border-stone-300 focus:border-brand-700"
                    }`}
                  />
                </div>
              </div>
              {bvnError && (
                <div className="rounded-[12px] bg-rose-50 p-2.5 text-[10px] text-rose-700 border border-rose-200">
                  {bvnError}
                </div>
              )}
              <button
                type="submit"
                disabled={isVerifyingBvn || bvnNumber.length !== 11 || !bvnDob}
                className="w-full rounded-full bg-brand-600 px-4 py-2 text-xs font-medium text-white hover:bg-brand-700 disabled:opacity-50 transition-all active:scale-[0.96]"
              >
                {isVerifyingBvn ? (
                  <>
                    <ArrowsClockwise weight="bold" className="h-3.5 w-3.5 animate-spin" />
                    <span>Verifying BVN...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck weight="bold" className="h-3.5 w-3.5" />
                    <span>Verify BVN via Zeeh</span>
                  </>
                )}
              </button>
            </form>
          ) : (
            <div className="flex items-center gap-2 rounded-[12px] bg-emerald-50 p-3 text-xs text-emerald-800 border border-emerald-200 font-medium">
              <CheckCircle weight="fill" className="h-4 w-4 text-emerald-600" />
              <span>BVN verified via Zeeh Africa. Settlement rails enabled.</span>
            </div>
          )}
        </div>

        <p className="text-[10px] text-stone-400 text-center leading-relaxed">
          All identity data is verified in real-time via Zeeh Africa&apos;s secure KYC API and is never stored in plaintext on our servers.
        </p>
      </section>
    </div>
  );
}
