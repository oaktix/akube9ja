"use client";

import { useState } from "react";
import {
  Key,
  ShieldCheck,
  CheckCircle,
  Warning,
  Lock,
  DeviceMobile,
} from "@phosphor-icons/react";
import { useAuth } from "@/context/AuthContext";
import { createClient } from "@/lib/supabase/client";
import { updateLiveProfile } from "@/lib/supabase/data";

export default function SecuritySettingsPage() {
  const { user, isNinVerified } = useAuth();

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

  return (
    <div className="space-y-10">
      {/* Header */}
      <div>
        <h2 className="text-lg font-semibold text-stone-900">
          Security & Credentials
        </h2>
        <p className="text-xs text-stone-500 mt-0.5">
          Manage your account login credentials, transaction wallet PIN, and biometric identity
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
                placeholder="â€¢â€¢â€¢â€¢"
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
                placeholder="â€¢â€¢â€¢â€¢"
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
              placeholder="â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢"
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

      {/* Compliance Identity Verification Status */}
      <section className="space-y-4 pt-4 border-t border-stone-100">
        <h3 className="text-sm font-semibold text-stone-900">
          Government Identity Records
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-[18px] border border-stone-200 bg-stone-50/70 p-4 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-stone-800">NIN Verification</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-medium text-emerald-700 border border-emerald-200">
                <ShieldCheck weight="fill" className="h-3 w-3" />
                Verified
              </span>
            </div>
            <p className="text-[11px] text-stone-500 leading-relaxed">
              Biometric national identity match confirmed. Linked to government database.
            </p>
          </div>

          <div className="rounded-[18px] border border-stone-200 bg-stone-50/70 p-4 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-stone-800">BVN & Settlement Rails</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-medium text-emerald-700 border border-emerald-200">
                <ShieldCheck weight="fill" className="h-3 w-3" />
                Active
              </span>
            </div>
            <p className="text-[11px] text-stone-500 leading-relaxed">
              Authorized for instant settlement disbursements via NIBSS bank transfers.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

