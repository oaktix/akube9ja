"use client";

import { useState, useEffect } from "react";
import {
  Camera,
  Lock,
  ShieldCheck,
  FloppyDisk,
  Warning,
  MapPin,
  CheckCircle,
  EyeSlash,
  Trash,
  CircleNotch,
} from "@phosphor-icons/react";
import { useAuth } from "@/context/AuthContext";
import { NIGERIAN_STATES } from "@/lib/data";
import { UserAddress } from "@/lib/users";
import { updateLiveProfile, getLiveProfile } from "@/lib/supabase/data";
import { compressImageFile } from "@/lib/utils";

export default function ProfileSettingsPage() {
  const { user, isNinVerified, updateProfile, deleteAccount } = useAuth();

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

  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  useEffect(() => {
    if (user) {
      if (user.name) setName(user.name);
      if (user.email) setEmail(user.email);
      if (user.phone) setPhone(user.phone);
      if (user.avatar) setAvatar(user.avatar);
      if (user.address) {
        setAddress({
          houseNumber: user.address.houseNumber || "",
          landmark: user.address.landmark || "",
          area: user.address.area || "Ikeja",
          city: user.address.city || "Ikeja",
          state: user.address.state || "Lagos",
        });
      }
    }

    async function loadLive() {
      if (!user?.id) {
        setIsLoadingProfile(false);
        return;
      }
      try {
        const live = await getLiveProfile(user.id);
        if (live) {
          if (live.full_name) setName(live.full_name);
          if (live.email) setEmail(live.email);
          if (live.phone_number) setPhone(live.phone_number);
          if (live.avatar_url) setAvatar(live.avatar_url);
          setAddress({
            houseNumber: live.house_number || "",
            landmark: live.landmark || "",
            area: live.area || "Ikeja",
            city: live.city || "Ikeja",
            state: live.state || "Lagos",
          });
        }
      } catch (err) {
        console.error("Error fetching live profile:", err);
      } finally {
        setIsLoadingProfile(false);
      }
    }

    loadLive();
  }, [user]);

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Local preview immediately
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string") {
        setAvatar(reader.result);
      }
    };
    reader.readAsDataURL(file);

    // Upload to Cloudinary route with client-side compression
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
      name: isNinVerified ? user?.name : name,
      avatar,
      email,
      phone,
      address,
    };

    // 1. Update Auth Context
    const res = updateProfile(updatedProfilePayload);

    // 2. Persist to Supabase if connected
    if (user?.id) {
      try {
        await updateLiveProfile(user.id, updatedProfilePayload);
      } catch (err) {
        console.error("Failed to sync profile update to Supabase:", err);
      }
    }

    if (res.success) {
      setSaveStatus("saved");
      setTimeout(() => setSaveStatus("idle"), 2500);
    } else {
      setSaveStatus("error");
      setErrorMessage(res.error || "Failed to update profile.");
    }
  };

  return (
    <div className="space-y-8">
      {/* Section Header */}
      <div>
        <h2 className="text-lg font-semibold text-stone-900">
          Personal Profile & Identity
        </h2>
        <p className="text-xs text-stone-500 mt-0.5">
          Your public marketplace identity and private contact records
        </p>
      </div>

      {isLoadingProfile ? (
        <div className="space-y-6 animate-pulse">
          <div className="flex items-center gap-5">
            <div className="h-20 w-20 rounded-full bg-stone-200" />
            <div className="space-y-2">
              <div className="h-8 w-28 bg-stone-200 rounded-xl" />
              <div className="h-3 w-48 bg-stone-100 rounded" />
            </div>
          </div>
          <div className="h-10 bg-stone-100 rounded-[14px]" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="h-10 bg-stone-100 rounded-[14px]" />
            <div className="h-10 bg-stone-100 rounded-[14px]" />
          </div>
          <div className="h-40 bg-stone-100 rounded-[14px]" />
        </div>
      ) : (
      <form onSubmit={handleSaveAccount} className="space-y-6">
        {/* Avatar Upload */}
        <div className="flex items-center gap-5">
          <div className="relative group">
            <div className="h-20 w-20 rounded-full overflow-hidden border-2 border-stone-200 bg-stone-100 flex items-center justify-center shadow-xs">
              {avatar ? (
                <img src={avatar} alt="Profile" className="h-full w-full object-cover" />
              ) : (
                <span className="text-2xl font-semibold text-stone-400">
                  {name.charAt(0) || "U"}
                </span>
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
            >
            </input>
          </div>
          <div>
            <label
              htmlFor="avatar-upload"
              className="inline-block cursor-pointer rounded-xl bg-stone-900 px-4 py-2 text-xs font-medium text-white hover:bg-stone-800 transition-colors shadow-xs active:scale-[0.98]"
            >
              Change Photo
            </label>
            <p className="text-[11px] text-stone-400 mt-1">
              Required for peer inspection trust. JPG or PNG up to 5MB.
            </p>
          </div>
        </div>

        {/* Legal Name */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-stone-700">Full Legal Name</label>
            {isNinVerified ? (
              <span className="flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-800 border border-emerald-200">
                <ShieldCheck className="h-3 w-3 text-emerald-600" />
                Locked to verified NIN record
              </span>
            ) : (
              <span className="text-[10px] text-amber-600 font-medium">
                Unverified (requires NIN on onboarding)
              </span>
            )}
          </div>

          <div className="relative">
            <input
              type="text"
              value={name}
              disabled={isNinVerified}
              onChange={(e) => setName(e.target.value)}
              className={`w-full rounded-[14px] border px-3.5 py-2.5 text-xs focus:outline-none transition-colors ${
                isNinVerified
                  ? "bg-stone-100 border-stone-200 text-stone-500 cursor-not-allowed"
                  : "bg-white border-stone-300 text-stone-900 focus:border-brand-700"
              }`}
            />
            {isNinVerified && (
              <Lock className="absolute right-3.5 top-3 h-4 w-4 text-stone-400" />
            )}
          </div>
          {isNinVerified && (
            <p className="text-[11px] text-stone-400">
              Matches your government-issued identity record and cannot be changed arbitrarily.
            </p>
          )}
        </div>

        {/* Email & Phone Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-stone-700">Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-[14px] border border-stone-300 bg-white px-3.5 py-2.5 text-xs text-stone-900 focus:border-brand-700 focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-stone-700">Phone Number (SMS OTP)</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-[14px] border border-stone-300 bg-white px-3.5 py-2.5 text-xs text-stone-900 focus:border-brand-700 focus:outline-none"
            />
          </div>
        </div>

        {/* Physical Address with Privacy Guard */}
        <div className="space-y-4 pt-4 border-t border-stone-100">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-stone-900">
            <MapPin className="h-4 w-4 text-brand-700" />
            <span>Physical Address & Location</span>
          </div>

          <div className="rounded-[14px] border border-brand-200 bg-brand-50/50 p-3.5 flex items-start gap-3">
            <EyeSlash weight="bold" className="h-4 w-4 text-brand-700 shrink-0 mt-0.5" />
            <p className="text-[11px] text-brand-900 leading-relaxed">
              <span className="font-semibold">Strict Privacy Guard:</span> Your house number and landmark are completely confidential and are only revealed to a verified buyer after payment is secured in escrow. Only your area, city, and state are visible to the public.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-stone-600">
                House Number or Flat <span className="text-stone-400">(Private until escrow funded)</span>
              </label>
              <input
                type="text"
                placeholder="e.g. Block 12, Flat 4"
                value={address.houseNumber}
                onChange={(e) => setAddress({ ...address, houseNumber: e.target.value })}
                className="w-full rounded-[14px] border border-stone-300 bg-white px-3.5 py-2 text-xs text-stone-900 focus:border-brand-700 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-stone-600">
                Nearest Landmark <span className="text-stone-400">(Private until escrow funded)</span>
              </label>
              <input
                type="text"
                placeholder="e.g. Opposite FCMB Bank"
                value={address.landmark}
                onChange={(e) => setAddress({ ...address, landmark: e.target.value })}
                className="w-full rounded-[14px] border border-stone-300 bg-white px-3.5 py-2 text-xs text-stone-900 focus:border-brand-700 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-stone-700">
                Area or Neighborhood <span className="text-brand-700">(Public on listing)</span>
              </label>
              <input
                type="text"
                placeholder="e.g. Allen Avenue, Ikeja"
                value={address.area}
                onChange={(e) => setAddress({ ...address, area: e.target.value })}
                className="w-full rounded-[14px] border border-stone-300 bg-white px-3.5 py-2 text-xs text-stone-900 focus:border-brand-700 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-stone-700">
                City <span className="text-brand-700">(Public on listing)</span>
              </label>
              <input
                type="text"
                placeholder="e.g. Ikeja"
                value={address.city}
                onChange={(e) => setAddress({ ...address, city: e.target.value })}
                className="w-full rounded-[14px] border border-stone-300 bg-white px-3.5 py-2 text-xs text-stone-900 focus:border-brand-700 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2 space-y-1">
              <label className="text-[11px] font-medium text-stone-700">
                State of Residence
              </label>
              <select
                value={address.state}
                onChange={(e) => setAddress({ ...address, state: e.target.value })}
                className="w-full rounded-[14px] border border-stone-300 bg-white px-3.5 py-2 text-xs text-stone-900 focus:border-brand-700 focus:outline-none"
              >
                {NIGERIAN_STATES.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {errorMessage && (
          <div className="rounded-[12px] bg-red-50 p-3 text-xs text-red-700 border border-red-200">
            {errorMessage}
          </div>
        )}

        {saveStatus === "saved" && (
          <div className="flex items-center gap-2 rounded-[12px] bg-emerald-50 p-3 text-xs text-emerald-800 border border-emerald-200 font-medium">
            <CheckCircle weight="fill" className="h-4 w-4 text-emerald-600" />
            <span>Profile updated successfully</span>
          </div>
        )}

        {/* Action Button: Apple Pill */}
        <div className="pt-4 border-t border-stone-200 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setShowDeleteConfirm(true)}
            className="text-xs font-medium text-red-600 hover:text-red-700 flex items-center gap-1.5 transition-colors active:scale-[0.96]"
          >
            <Trash className="h-4 w-4" />
            <span>Delete Account</span>
          </button>

          <button
            type="submit"
            disabled={saveStatus === "saving"}
            className="flex items-center gap-2 rounded-full bg-brand-500 hover:bg-brand-600 px-6 py-2.5 text-xs font-medium text-white shadow-xs disabled:opacity-50 transition-all active:scale-[0.96]"
          >
            <FloppyDisk className="h-4 w-4" />
            <span>{saveStatus === "saving" ? "Saving..." : "Save Profile"}</span>
          </button>
        </div>
      </form>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-[22px] border border-stone-200 bg-white p-6 space-y-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-red-50 text-red-600">
              <Warning className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-stone-900">
                Permanently Delete Account?
              </h3>
              <p className="text-xs text-stone-500 mt-1 leading-relaxed">
                This will delete your verified identity, active listings, order receipts, and wallet history. This action cannot be undone.
              </p>
            </div>
            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                className="flex-1 rounded-xl border border-stone-200 bg-white py-2 text-xs font-medium text-stone-700 hover:bg-stone-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={deleteAccount}
                className="flex-1 rounded-xl bg-red-600 py-2 text-xs font-medium text-white hover:bg-red-700 shadow-xs"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


