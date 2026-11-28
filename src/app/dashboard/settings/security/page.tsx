"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Key,
  ShieldCheck,
  CheckCircle,
  Lock,
  Shield,
  ArrowRight,
  CreditCard,
  ArrowsClockwise,
} from "@phosphor-icons/react";
import { NINVerificationModal } from "@/components/auth/NINVerificationModal";
import { useAuth } from "@/context/AuthContext";
import { createClient } from "@/lib/supabase/client";
import { updateLiveProfile } from "@/lib/supabase/data";

export default function SecuritySettingsPage() {
  const { user, isNinVerified: authNinVerified, isBvnVerified: authBvnVerified, refreshProfile } = useAuth();

  // Password state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordStatus, setPasswordStatus] = useState<"idle" | "saving" | "success" | "error">("idle");
  const [passwordError, setPasswordError] = useState("");

  // Wallet PIN state
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [pinStatus, setPinStatus] = useState<"idle" | "saving" | "success" | "error">("idle");
  const [pinError, setPinError] = useState("");

  // NIN verification popup state
  const [showNinPopup, setShowNinPopup] = useState(false);

  // Authoritative verification status synced from Supabase database
  const [ninVerified, setNinVerified] = useState<boolean>(authNinVerified);
  const [bvnVerified, setBvnVerified] = useState<boolean>(authBvnVerified);
  const [verifiedName, setVerifiedName] = useState<string>(user?.name || "");
  const [verifiedDob, setVerifiedDob] = useState<string>(user?.dateOfBirth || "");
  const [isSyncingStatus, setIsSyncingStatus] = useState<boolean>(true);

  const syncVerificationStatus = useCallback(async () => {
    if (!user?.id) {
      setIsSyncingStatus(false);
      return;
    }

    try {
      setIsSyncingStatus(true);
      const syncedUser = await refreshProfile();
      if (syncedUser) {
        setNinVerified(syncedUser.isNinVerified === true);
        setBvnVerified(syncedUser.isBvnVerified === true);
        setVerifiedName(syncedUser.name || "");
        setVerifiedDob(syncedUser.dateOfBirth || "");
      } else {
        // Fallback direct admin-backed fetch if context refresh didn't return row
        const res = await fetch(
          `/api/profile/update?userId=${encodeURIComponent(user.id)}&t=${Date.now()}`,
          { cache: "no-store" }
        );
        if (res.ok) {
          const data = await res.json();
          if (data.success && data.profile) {
            setNinVerified(data.profile.is_nin_verified === true);
            setBvnVerified(data.profile.is_bvn_verified === true);
            setVerifiedName(data.profile.full_name || "");
            setVerifiedDob(data.profile.date_of_birth || "");
          }
        }
      }
    } catch {
      // keep fallback state
    } finally {
      setIsSyncingStatus(false);
    }
  }, [user?.id, refreshProfile]);

  useEffect(() => {
    syncVerificationStatus();
  }, [syncVerificationStatus]);

  // Keep local state in sync when AuthContext updates
  useEffect(() => {
    setNinVerified(authNinVerified);
    setBvnVerified(authBvnVerified);
    if (user?.name) setVerifiedName(user.name);
    if (user?.dateOfBirth) setVerifiedDob(user.dateOfBirth);
  }, [authNinVerified, authBvnVerified, user?.name, user?.dateOfBirth]);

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
      setNewPin("");
      setConfirmPin("");
      setTimeout(() => setPinStatus("idle"), 3000);
    } catch (err: any) {
      setPinStatus("error");
      setPinError(err.message || "Failed to update Wallet PIN.");
    }
  };

  const handleVerifyNin = () => {
    setShowNinPopup(true);
  };

  return (
    <div className="space-y-10">
      {/* Header */}
      <div>
        <h2 className="text-lg font-semibold text-stone-900">
          Security &amp; Credentials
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

      {/* Government Identity Verification */}
      <section className="space-y-4 pt-4 border-t border-stone-100">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-stone-900">
              Government Identity Verification
            </h3>
            <p className="text-xs text-stone-500 mt-0.5">
              Verify your National ID (NIN) and Bank Verification Number (BVN) to unlock
              full marketplace capabilities including escrow trading and settlements.
            </p>
          </div>
          <button
            type="button"
            onClick={syncVerificationStatus}
            disabled={isSyncingStatus}
            title="Refresh verification status from database"
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-[11px] font-medium text-stone-600 hover:bg-stone-50 disabled:opacity-50 shrink-0"
          >
            <ArrowsClockwise className={`h-3.5 w-3.5 ${isSyncingStatus ? "animate-spin" : ""}`} />
            <span>{isSyncingStatus ? "Syncing..." : "Refresh"}</span>
          </button>
        </div>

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
                  National Identification Number
                </p>
              </div>
            </div>
            {isSyncingStatus ? (
              <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-medium border bg-stone-100 text-stone-600 border-stone-200">
                <ArrowsClockwise className="h-3 w-3 animate-spin" />
                Checking...
              </span>
            ) : (
              <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-medium border ${
                ninVerified
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-rose-50 text-rose-700 border-rose-200"
              }`}>
                <ShieldCheck weight="fill" className="h-3 w-3" />
                {ninVerified ? "Verified" : "Pending"}
              </span>
            )}
          </div>

          {!isSyncingStatus && !ninVerified ? (
            <div className="space-y-3">
              <p className="text-[11px] text-stone-500 leading-relaxed">
                Your National ID is not yet verified. Tap below to verify instantly — your legal name and date of birth will be pulled from your NIN record automatically.
              </p>
              <button
                type="button"
                onClick={handleVerifyNin}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-brand-600 px-4 py-2.5 text-xs font-medium text-white hover:bg-brand-700 transition-all active:scale-[0.96]"
              >
                <ShieldCheck weight="bold" className="h-4 w-4" />
                <span>Verify NIN Now</span>
              </button>
            </div>
          ) : !isSyncingStatus && ninVerified ? (
            <div className="rounded-[12px] bg-emerald-50 p-3.5 text-xs text-emerald-800 border border-emerald-200 space-y-1">
              <div className="flex items-center gap-2 font-medium">
                <CheckCircle weight="fill" className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>NIN verified. Your identity is confirmed.</span>
              </div>
              {(verifiedName || verifiedDob) && (
                <div className="pl-6 text-[11px] text-emerald-700/90 flex flex-wrap gap-x-4 gap-y-0.5">
                  {verifiedName && (
                    <span>
                      Legal Name: <strong className="text-emerald-900">{verifiedName}</strong>
                    </span>
                  )}
                  {verifiedDob && (
                    <span>
                      DOB: <strong className="text-emerald-900 font-mono">{verifiedDob}</strong>
                    </span>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="h-11 rounded-[12px] bg-stone-100 animate-pulse" />
          )}
        </div>

        {/* BVN Verification Card */}
        <div className="rounded-[18px] border border-stone-200 bg-white p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-50 text-brand-700">
                <CreditCard className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-stone-900">BVN Verification</h4>
                <p className="text-[10px] text-stone-500">
                  Bank Verification Number is required for wallet setup and withdrawals.
                </p>
              </div>
            </div>
            <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-medium border ${
              bvnVerified
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : "bg-stone-100 text-stone-700 border-stone-200"
            }`}>
              <ShieldCheck weight="fill" className="h-3 w-3" />
              {bvnVerified ? "Verified" : "Pending"}
            </span>
          </div>
          {!bvnVerified ? (
            <div className="rounded-[12px] border border-stone-200 bg-stone-50 p-4 text-center">
              <p className="text-xs text-stone-600 mb-3">
                BVN verification is completed during wallet setup.
              </p>
              <Link
                href="/dashboard/wallet?action=setup"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-brand-600 px-5 py-2.5 text-xs font-medium text-white hover:bg-brand-700 active:scale-[0.95] transition-all"
              >
                <span>Go to Wallet Setup</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-[12px] bg-emerald-50 p-3 text-xs text-emerald-800 border border-emerald-200 font-medium">
              <CheckCircle weight="fill" className="h-4 w-4 text-emerald-600" />
              <span>BVN verified. Settlement rails enabled.</span>
            </div>
          )}
        </div>

        <p className="text-[10px] text-stone-400 text-center leading-relaxed">
          All identity data is verified in real-time via our secure KYC service and is never stored in plaintext on our servers.
        </p>
      </section>

      {/* NIN Verification Instant Popup */}
      {showNinPopup && (
        <NINVerificationModal
          isOpen={showNinPopup}
          onClose={() => {
            setShowNinPopup(false);
            syncVerificationStatus();
          }}
          onVerified={() => syncVerificationStatus()}
        />
      )}
    </div>
  );
}
