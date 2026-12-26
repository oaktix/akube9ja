"use client";

import { useEffect, useState } from "react";
import { UploadSimple, Warning, ShieldCheck, ArrowRight } from "@phosphor-icons/react";
import { useAuth } from "@/context/AuthContext";
import { InitialsAvatar } from "@/components/ui/InitialsAvatar";

interface RequiredProfilePictureProps {
  onComplete: () => void;
}

export function RequiredProfilePicture({ onComplete }: RequiredProfilePictureProps) {
  const { user, updateProfile } = useAuth();
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Only show if user exists and has no avatar
    if (user?.avatar) {
      onComplete();
    }
  }, [user?.avatar, onComplete]);

  const handleAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsUploading(true);
      setError(null);

      const uploadData = new FormData();
      uploadData.append("file", file);
      uploadData.append("folder", "akube9ja/avatars");

      const res = await fetch("/api/upload", {
        method: "POST",
        body: uploadData,
      });

      const data = await res.json();
      if (data.url) {
        setAvatarPreview(data.url);
      } else {
        setError(data.error || "Failed to upload photo");
      }
    } catch {
      setError("Photo upload failed. Please try again.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleSaveAvatar = async () => {
    if (!avatarPreview) {
      setError("Please upload a profile photo before continuing.");
      return;
    }

    setIsUploading(true);
    try {
      if (user?.id) {
        const res = await fetch("/api/profile/update", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ avatar: avatarPreview }),
        });
        const data = await res.json();
        if (!res.ok || !data.success) throw new Error(data.error || "Failed to save profile photo.");
      }
      updateProfile({ avatar: avatarPreview });
      onComplete();
    } catch (err: any) {
      setError(err?.message || "Failed to save profile photo.");
    } finally {
      setIsUploading(false);
    }
  };

  if (!user || user.avatar) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-[22px] border border-stone-200 bg-white p-6 shadow-2xl animate-in fade-in zoom-in-95">
        <div className="flex flex-col items-center text-center space-y-5">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-100 text-brand-700">
            <ShieldCheck className="h-8 w-8" />
          </div>
          <div className="space-y-1">
            <h3 className="text-lg font-semibold text-stone-900 tracking-tight">
              Profile Photo Required
            </h3>
            <p className="text-xs text-stone-500 leading-relaxed max-w-xs">
              For security, every buyer and seller must have a profile photo so you can recognize each other before meeting for physical handover.
            </p>
          </div>

          <div className="relative h-24 w-24 rounded-full overflow-hidden bg-stone-200 border-2 border-stone-300 flex items-center justify-center shrink-0 mx-auto">
            {avatarPreview ? (
              <img src={avatarPreview} alt="Preview" className="h-full w-full object-cover" />
            ) : (
              <InitialsAvatar name={user.name || "User"} size="xl" />
            )}
            {isUploading && (
              <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                <span className="text-[10px] text-white font-medium">Uploading...</span>
              </div>
            )}
          </div>

          <label className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 bg-stone-50 px-3.5 py-2 text-xs font-medium text-stone-800 cursor-pointer hover:bg-stone-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
            <UploadSimple weight="bold" className="h-4 w-4 text-brand-700" />
            <span>{isUploading ? "Uploading..." : "Upload Profile Photo"}</span>
            <input
              type="file"
              accept="image/*"
              disabled={isUploading}
              className="hidden"
              onChange={handleAvatarFileChange}
            />
          </label>
          <p className="text-[10px] text-stone-400">JPG or PNG, max 5MB. Required to continue.</p>

          {error && (
            <div className="flex items-start gap-2 rounded-[12px] border border-rose-200 bg-rose-50 px-3.5 py-2.5">
              <Warning className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" weight="fill" />
              <p className="text-xs text-rose-700 font-medium">{error}</p>
            </div>
          )}

          <button
            onClick={handleSaveAvatar}
            disabled={!avatarPreview || isUploading}
            className="w-full flex items-center justify-center gap-2 rounded-full bg-brand-600 py-3 text-xs font-medium text-white hover:bg-brand-700 disabled:opacity-40 disabled:cursor-not-allowed transition-all active:scale-[0.95]"
          >
            <span>{isUploading ? "Saving..." : "Save & Continue"}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
