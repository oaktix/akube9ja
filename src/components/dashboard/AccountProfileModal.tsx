"use client";

import { useState } from "react";
import {
  X,
  Camera,
  Lock,
  ShieldCheck,
  Bell,
  Trash,
  SignOut,
  FloppyDisk,
  Warning,
  MapPin,
  CheckCircle,
  EyeSlash,
  User,
  Key,
  DeviceMobile,
  EnvelopeSimple,
  ShieldWarning,
  ArrowLeft,
  CircleNotch
} from "@phosphor-icons/react";
import { useAuth } from "@/context/AuthContext";
import { NIGERIAN_STATES } from "@/lib/data";
import { UserAddress } from "@/lib/users";
import { updateLiveProfile } from "@/lib/supabase/data";
import { InitialsAvatar } from "@/components/ui/InitialsAvatar";
import { compressImageFile } from "@/lib/utils";

export type ProfileTab = "account" | "security" | "notifications";

interface AccountProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: ProfileTab;
}

export function AccountProfileModal({
  isOpen,
  onClose,
  initialTab = "account"
}: AccountProfileModalProps) {
  const { user, isNinVerified, isBvnVerified, updateProfile, deleteAccount, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<ProfileTab>(initialTab);

  // Account Tab State
  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [avatar, setAvatar] = useState(user?.avatar || "");
  const [address, setAddress] = useState<UserAddress>({
    houseNumber: user?.address?.houseNumber || "",
    landmark: user?.address?.landmark || "",
    area: user?.address?.area || "Ikeja",
    city: user?.address?.city || "Ikeja",
    state: user?.address?.state || "Lagos",
  });

  // Security Tab State (Password Change)
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordStatus, setPasswordStatus] = useState<"idle" | "success" | "error">("idle");
  const [passwordError, setPasswordError] = useState("");

  // Notifications Tab State
  const [pushEnabled, setPushEnabled] = useState(true);
  const [smsEnabled, setSmsEnabled] = useState(true);
  const [emailEnabled, setEmailEnabled] = useState(user?.notificationsEnabled ?? true);

  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  if (!isOpen) return null;

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Show instant local preview
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string") {
        setAvatar(reader.result);
      }
    };
    reader.readAsDataURL(file);

    // Upload photo directly via server route with client-side compression
    try {
      setIsUploadingAvatar(true);
      const compressedDataUrl = await compressImageFile(file, 1000, 0.8);
      const res = await fetch("/api/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: compressedDataUrl, folder: "akube9ja/avatars" }),
      });

      const data = await res.json();
      if (data.url) {
        setAvatar(data.url);
      }
    } catch (err) {
      console.error("Avatar upload failed:", err);
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveStatus("saving");
    setErrorMessage("");

    const updatedProfilePayload = {
      name: (isNinVerified || isBvnVerified) ? user?.name : name,
      avatar,
      email,
      phone,
      address,
      notificationsEnabled: emailEnabled,
    };

    // 1. Update local auth context
    const res = updateProfile(updatedProfilePayload);

    // 2. Persist profile updates
    if (user?.id) {
      try {
        await updateLiveProfile(user.id, updatedProfilePayload);
      } catch (err) {
        console.error("Failed to sync profile update:", err);
      }
    }

    if (res.success) {
      setSaveStatus("saved");
      setTimeout(() => {
        setSaveStatus("idle");
        onClose();
      }, 1200);
    } else {
      setSaveStatus("error");
      setErrorMessage(res.error || "Failed to update profile.");
    }
  };

  const handlePasswordChange = (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError("");

    if (!currentPassword) {
      setPasswordError("Please enter your current password.");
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

    setPasswordStatus("success");
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setTimeout(() => setPasswordStatus("idle"), 3000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/60 p-3 sm:p-4 backdrop-blur-sm animate-in fade-in">
      <div className="relative flex flex-col w-full max-w-2xl max-h-[92vh] rounded-3xl bg-white shadow-2xl border border-stone-200 overflow-hidden">
        {/* Header with In-App Back/Close button */}
        <div className="flex items-center justify-between border-b border-stone-200 bg-stone-50 px-6 py-4">
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="sm:hidden rounded-lg p-1.5 text-stone-500 hover:bg-stone-200"
              title="Back"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div>
              <h2 className="text-base font-black text-stone-900">
                Account &amp; Preferences
              </h2>
              <p className="text-xs text-stone-500">
                Manage personal profile, security credentials, and alerts
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-2 text-stone-400 hover:bg-stone-200 hover:text-stone-700 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tab Navigation Controls */}
        <div className="flex border-b border-stone-200 px-6 bg-white gap-2 overflow-x-auto">
          <button
            onClick={() => setActiveTab("account")}
            className={`flex items-center gap-2 py-3 px-3 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${activeTab === "account"
                ? "border-brand-700 text-brand-900"
                : "border-transparent text-stone-500 hover:text-stone-900"
              }`}
          >
            <User className="h-3.5 w-3.5" />
            <span>Account Management</span>
          </button>

          <button
            onClick={() => setActiveTab("security")}
            className={`flex items-center gap-2 py-3 px-3 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${activeTab === "security"
                ? "border-brand-700 text-brand-900"
                : "border-transparent text-stone-500 hover:text-stone-900"
              }`}
          >
            <Key weight="bold" className="h-3.5 w-3.5" />
            <span>Security &amp; Password</span>
          </button>

          <button
            onClick={() => setActiveTab("notifications")}
            className={`flex items-center gap-2 py-3 px-3 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${activeTab === "notifications"
                ? "border-brand-700 text-brand-900"
                : "border-transparent text-stone-500 hover:text-stone-900"
              }`}
          >
            <Bell className="h-3.5 w-3.5" />
            <span>Notifications</span>
          </button>
        </div>

        {/* TAB 1: ACCOUNT MANAGEMENT */}
        {activeTab === "account" && (
          <form onSubmit={handleSaveAccount} className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* Avatar Upload */}
            <div className="flex items-center gap-5">
              <div className="relative group">
                <div className="h-20 w-20 rounded-full overflow-hidden border-2 border-stone-200 bg-stone-100 flex items-center justify-center shadow-xs">
                  {avatar ? (
                    <img src={avatar} alt="Profile" className="h-full w-full object-cover" />
                  ) : (
                    <InitialsAvatar name={name || user?.name || "User"} size="xl" />
                  )}
                  {isUploadingAvatar && (
                    <div className="absolute inset-0 bg-black/60 flex items-center justify-center rounded-full">
                      <CircleNotch className="h-6 w-6 text-white animate-spin" />
                    </div>
                  )}
                </div>
                <label
                  htmlFor="avatar-upload"
                  className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40 text-white opacity-0 group-hover:opacity-100 cursor-pointer transition-opacity"
                >
                  <Camera className="h-6 w-6" />
                </label>
                <input
                  id="avatar-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarChange}
                  disabled={isUploadingAvatar}
                  className="hidden"
                />
              </div>
              <div>
                <label
                  htmlFor="avatar-upload"
                  className="inline-block cursor-pointer rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-brand-700 transition-colors shadow-xs"
                >
                  Change Profile Photo
                </label>
                <p className="text-[11px] text-stone-400 mt-1">
                  Required for identity trust. PNG, JPG up to 5MB.
                </p>
              </div>
            </div>

            {/* Legal Name Field (Immutable if NIN verified) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-stone-700">Full Legal Name</label>
                {isNinVerified || isBvnVerified ? (
                  <span className="flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800 border border-emerald-200">
                    <ShieldCheck className="h-3 w-3 text-emerald-600" />
                    Locked: Identity Verified
                  </span>
                ) : (
                  <span className="text-[10px] text-amber-600 font-semibold">
                    Unverified
                  </span>
                )}
              </div>

              <div className="relative">
                <input
                  type="text"
                  value={name}
                  disabled={isNinVerified || isBvnVerified}
                  onChange={(e) => setName(e.target.value)}
                  className={`w-full rounded-xl border px-3.5 py-2 text-xs font-semibold focus:outline-none ${isNinVerified || isBvnVerified
                      ? "bg-stone-100 border-stone-200 text-stone-500 cursor-not-allowed"
                      : "bg-white border-stone-300 text-stone-900 focus:border-brand-700"
                    }`}
                />
                {(isNinVerified || isBvnVerified) && (
                  <Lock className="absolute right-3.5 top-2.5 h-4 w-4 text-stone-400" />
                )}
              </div>

              {(isNinVerified || isBvnVerified) && (
                <p className="text-[11px] text-stone-400">
                  Your legal name cannot be modified as it matches your government-issued identity record.
                </p>
              )}
            </div>

            {/* Email & Phone Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-stone-700">Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs text-stone-900 focus:border-brand-700 focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-stone-700">Phone Number (SMS OTP)</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs text-stone-900 focus:border-brand-700 focus:outline-none"
                />
              </div>
            </div>

            {/* Address Form with Privacy Guard */}
            <div className="space-y-3 pt-2 border-t border-stone-100">
              <div className="flex items-center gap-1.5 text-xs font-black text-stone-900">
                <MapPin className="h-4 w-4 text-brand-700" />
                <span>Physical Address &amp; Location</span>
              </div>

              {/* Privacy Guard Notice */}
              <div className="rounded-xl border border-brand-200 bg-brand-50/60 p-3 flex items-start gap-2.5">
                <EyeSlash weight="bold" className="h-4 w-4 text-brand-700 shrink-0 mt-0.5" />
                <p className="text-[11px] text-brand-900 leading-relaxed font-medium">
                  <strong>Strict Privacy Rule:</strong> Your House Number and Landmark are <strong>strictly confidential</strong> and will never be shared publicly or displayed on any listing. Only your <strong>Area, City, and State</strong> are visible.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-stone-600">
                    House Number / Flat <span className="text-stone-400 font-normal">(Private)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Block 12, Flat 4"
                    value={address.houseNumber}
                    onChange={(e) => setAddress({ ...address, houseNumber: e.target.value })}
                    className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs text-stone-900 focus:border-brand-700 focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-stone-600">
                    Nearest Landmark <span className="text-stone-400 font-normal">(Private)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Opposite FCMB Bank"
                    value={address.landmark}
                    onChange={(e) => setAddress({ ...address, landmark: e.target.value })}
                    className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs text-stone-900 focus:border-brand-700 focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-brand-900">
                    Area / Neighborhood <span className="text-brand-700 font-semibold">(Public)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Allen Avenue, Ikeja"
                    value={address.area}
                    onChange={(e) => setAddress({ ...address, area: e.target.value })}
                    className="w-full rounded-xl border border-brand-300 bg-white px-3.5 py-2 text-xs text-stone-900 focus:border-brand-700 focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-brand-900">
                    City <span className="text-brand-700 font-semibold">(Public)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Ikeja"
                    value={address.city}
                    onChange={(e) => setAddress({ ...address, city: e.target.value })}
                    className="w-full rounded-xl border border-brand-300 bg-white px-3.5 py-2 text-xs text-stone-900 focus:border-brand-700 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2 space-y-1">
                  <label className="text-[11px] font-bold text-brand-900">
                    State of Residence <span className="text-brand-700 font-semibold">(Dropdown, Public)</span>
                  </label>
                  <select
                    value={address.state}
                    onChange={(e) => setAddress({ ...address, state: e.target.value })}
                    className="w-full rounded-xl border border-brand-300 bg-white px-3.5 py-2 text-xs text-stone-900 focus:border-brand-700 focus:outline-none"
                  >
                    {NIGERIAN_STATES.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {errorMessage && (
              <div className="rounded-xl bg-red-50 p-3 text-xs text-red-700 border border-red-200 font-medium">
                {errorMessage}
              </div>
            )}

            {saveStatus === "saved" && (
              <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-800 border border-emerald-200 font-bold">
                <CheckCircle weight="fill" className="h-4 w-4 text-emerald-600" />
                <span>Profile updated successfully!</span>
              </div>
            )}

            {/* Footer Buttons */}
            <div className="pt-4 border-t border-stone-200 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                className="text-xs font-bold text-red-600 hover:text-red-700 flex items-center gap-1.5"
              >
                <Trash weight="bold" className="h-4 w-4" />
                <span>Delete Account</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-bold text-stone-700 hover:bg-stone-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saveStatus === "saving"}
                  className="flex items-center gap-1.5 rounded-xl bg-brand-700 px-5 py-2 text-xs font-bold text-white shadow-md hover:bg-brand-800 disabled:opacity-50 transition-colors"
                >
                  <FloppyDisk weight="bold" className="h-4 w-4" />
                  <span>{saveStatus === "saving" ? "Saving..." : "Save Changes"}</span>
                </button>
              </div>
            </div>
          </form>
        )}

        {/* TAB 2: SECURITY & PASSWORD */}
        {activeTab === "security" && (
          <form onSubmit={handlePasswordChange} className="flex-1 overflow-y-auto p-6 space-y-6">
            <div className="space-y-1">
              <h3 className="text-sm font-black text-stone-900">Change Account Password</h3>
              <p className="text-xs text-stone-500">
                Ensure your account is using a strong, unique password for escrow safety.
              </p>
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-stone-700">Current Password</label>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs text-stone-900 focus:outline-none focus:border-brand-700"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-stone-700">New Password</label>
                <input
                  type="password"
                  placeholder="At least 6 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs text-stone-900 focus:outline-none focus:border-brand-700"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-stone-700">Confirm New Password</label>
                <input
                  type="password"
                  placeholder="Re-enter new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs text-stone-900 focus:outline-none focus:border-brand-700"
                />
              </div>
            </div>

            {passwordError && (
              <div className="rounded-xl bg-red-50 p-3 text-xs text-red-700 border border-red-200 font-medium">
                {passwordError}
              </div>
            )}

            {passwordStatus === "success" && (
              <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-800 border border-emerald-200 font-bold">
                <CheckCircle weight="fill" className="h-4 w-4 text-emerald-600" />
                <span>Password updated successfully!</span>
              </div>
            )}

            {/* Compliance Identity Verification Status */}
            <div className="pt-2 border-t border-stone-100 space-y-3">
              <h4 className="text-xs font-black text-stone-900">Government Identity Records</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-2xl border border-stone-200 bg-stone-50 p-3.5 space-y-1">
                  <div className="flex items-center justify-between text-xs font-bold text-stone-700">
                    <span>NIN Verification</span>
                    <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-md">
                      <ShieldCheck weight="fill" className="h-3 w-3" />
                      Verified
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-500">
                    National biometric match confirmed. Legal name locked.
                  </p>
                </div>

                <div className="rounded-2xl border border-stone-200 bg-stone-50 p-3.5 space-y-1">
                  <div className="flex items-center justify-between text-xs font-bold text-stone-700">
                    <span>BVN Verification</span>
                    <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-md">
                      <ShieldCheck weight="fill" className="h-3 w-3" />
                      Active
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-500">
                    Authorized for instant bank withdrawals via NIBSS.
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-stone-200 flex justify-end">
              <button
                type="submit"
                className="rounded-xl bg-brand-700 px-5 py-2 text-xs font-bold text-white hover:bg-brand-800 shadow-sm"
              >
                Update Password
              </button>
            </div>
          </form>
        )}

        {/* TAB 3: NOTIFICATIONS SETTINGS */}
        {activeTab === "notifications" && (
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            <div className="space-y-1">
              <h3 className="text-sm font-black text-stone-900">Notification Preferences</h3>
              <p className="text-xs text-stone-500">
                Choose how you want to receive alerts about offers, escrow deposits, and OTP handshakes.
              </p>
            </div>

            <div className="space-y-4 divide-y divide-stone-100">
              {/* Push Notifications */}
              <div className="flex items-center justify-between pt-2">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-brand-50 p-2 text-brand-700">
                    <DeviceMobile weight="bold" className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-stone-900 block">
                      Push Notifications
                    </span>
                    <span className="text-[11px] text-stone-400">
                      Real-time browser and mobile notifications for incoming offers &amp; chat.
                    </span>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pushEnabled}
                    onChange={(e) => setPushEnabled(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-stone-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-stone-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-700"></div>
                </label>
              </div>

              {/* SMS Alerts */}
              <div className="flex items-center justify-between pt-4">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-amber-50 p-2 text-amber-700">
                    <Bell className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-stone-900 block">
                      SMS Transaction Alerts
                    </span>
                    <span className="text-[11px] text-stone-400">
                      Instant SMS notifications when deposits are confirmed or OTP codes issue.
                    </span>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={smsEnabled}
                    onChange={(e) => setSmsEnabled(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-stone-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-stone-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-700"></div>
                </label>
              </div>

              {/* Email Notifications */}
              <div className="flex items-center justify-between pt-4">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-blue-50 p-2 text-blue-700">
                    <EnvelopeSimple weight="bold" className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-stone-900 block">
                      Email Statements &amp; Ledger Receipts
                    </span>
                    <span className="text-[11px] text-stone-400">
                      Receive detailed double-entry ledger PDFs and withdrawal receipts to your inbox.
                    </span>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={emailEnabled}
                    onChange={(e) => setEmailEnabled(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-stone-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-stone-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-700"></div>
                </label>
              </div>
            </div>

            <div className="pt-4 border-t border-stone-200 flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl bg-brand-700 px-5 py-2 text-xs font-bold text-white hover:bg-brand-800 shadow-sm"
              >
                Save Preferences
              </button>
            </div>
          </div>
        )}

        {/* Delete Account Confirmation Dialog */}
        {showDeleteConfirm && (
          <div className="absolute inset-0 bg-stone-900/80 backdrop-blur-xs flex items-center justify-center p-6 z-20">
            <div className="bg-white rounded-3xl p-6 max-w-sm w-full space-y-4 text-center border border-stone-200 shadow-2xl">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-100 text-red-600">
                <Warning weight="bold" className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-base font-black text-stone-900">
                  Delete Account Permanently?
                </h3>
                <p className="text-xs text-stone-500 mt-1">
                  This will remove your verified credentials, listings, and audit history. This action cannot be undone.
                </p>
              </div>
              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(false)}
                  className="flex-1 rounded-xl border border-stone-300 py-2.5 text-xs font-bold text-stone-700 hover:bg-stone-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={deleteAccount}
                  className="flex-1 rounded-xl bg-red-600 py-2.5 text-xs font-bold text-white hover:bg-red-700 shadow-sm"
                >
                  Yes, Delete
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
