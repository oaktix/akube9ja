"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  ShoppingBag,
  Tag,
  ArrowsClockwise,
  MapPin,
  CheckCircle,
  ArrowRight,
  Lock,
  Sparkle,
  UploadSimple,
  Warning,
  Key
} from "@phosphor-icons/react";
import { NIGERIAN_STATES } from "@/lib/data";
import { useAuth } from "@/context/AuthContext";
import { UserAddress, formatPublicLocation } from "@/lib/users";
import { InitialsAvatar } from "@/components/ui/InitialsAvatar";
import { ShimmerBadge } from "@/components/ui/ShimmerBadge";
import { setLiveWalletPin, updateLiveProfile } from "@/lib/supabase/data";
import { compressImageFile } from "@/lib/utils";
import { AkubeLogo } from "@/components/ui/AkubeLogo";

export default function OnboardingPage() {
  const router = useRouter();
  const { user, updateProfile, switchRole } = useAuth();

  // 5 Streamlined Steps (Email confirmation step bypassed per project policy)
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);

  // Step 1: Info & Role
  const [formData, setFormData] = useState({
    name: user?.name || "",
    email: user?.email || "",
    phone: user?.phone || "",
    role: "both" as "buy" | "sell" | "both",
  });
  const [step1Error, setStep1Error] = useState("");

  // Step 2: Picture Upload & NIN
  const [avatarPreview, setAvatarPreview] = useState(
    user?.avatar || null
  );
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [ninNumber, setNinNumber] = useState("");
  const [isVerifyingNin, setIsVerifyingNin] = useState(false);
  const [ninVerified, setNinVerified] = useState(false);
  const [step2Error, setStep2Error] = useState("");

  // Step 3: Address
  const [address, setAddress] = useState<UserAddress>({
    houseNumber: "",
    landmark: "",
    area: "",
    city: "",
    state: "Lagos",
  });
  const [addressError, setAddressError] = useState("");

  // Step 4: Wallet PIN
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [walletPinError, setWalletPinError] = useState("");
  const [isSavingPin, setIsSavingPin] = useState(false);

  // Advance from Step 1 directly to Step 2 (Photo & NIN)
  const handleProceedToStep2 = (e: React.FormEvent) => {
    e.preventDefault();
    setStep1Error("");

    if (!formData.name.trim() || formData.name.trim().split(" ").length < 2) {
      setStep1Error("Please enter your full legal name (first and last name).");
      return;
    }
    if (!formData.email.trim() || !formData.email.includes("@")) {
      setStep1Error("Please enter a valid email address.");
      return;
    }
    if (!/^[0-9]{10,11}$/.test(formData.phone.replace(/\s/g, ""))) {
      setStep1Error("Please enter a valid 10-11 digit Nigerian phone number.");
      return;
    }

    setStep(2);
  };

  // Upload photo directly to Cloudinary
  const handleAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsUploadingPhoto(true);
      setStep2Error("");

      const compressedDataUrl = await compressImageFile(file, 1000, 0.8);
      const res = await fetch("/api/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: compressedDataUrl, folder: "akube9ja/avatars" }),
      });

      const data = await res.json();
      if (data.url) {
        setAvatarPreview(data.url);
      } else {
        setStep2Error(data.error || "Failed to upload photo to Cloudinary");
      }
    } catch {
      setStep2Error("Photo upload failed. Please try again.");
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  // Handle Step 2 NIN Verification via Zeeh Africa KYC
  const handleVerifyNin = async (e: React.FormEvent) => {
    e.preventDefault();
    setStep2Error("");

    if (!avatarPreview) {
      setStep2Error("Please upload a clear profile photo before proceeding.");
      return;
    }
    if (ninNumber.length !== 11) {
      setStep2Error("NIN must be exactly 11 digits.");
      return;
    }

    setIsVerifyingNin(true);
    try {
      const res = await fetch("/api/kyc/verify-nin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nin: ninNumber.trim(), name: formData.name.trim() }),
      });
      const data = await res.json();

      if (!res.ok || !data.success || !data.verified) {
        setStep2Error(data.error || "NIN verification failed. Please check your NIN and try again.");
        setIsVerifyingNin(false);
        return;
      }

      // NIN verified via Zeeh — persist to profile
      setNinVerified(true);
      if (user?.id) {
        try {
          await updateLiveProfile(user.id, {
            avatar: avatarPreview ?? undefined,
            nin: ninNumber.trim(),
            is_nin_verified: true,
            role: formData.role === "sell" ? "seller" : "buyer",
          });
        } catch (err) {
          console.warn("Failed to sync NIN & avatar to Supabase:", err);
        }
      }
      updateProfile({
        avatar: avatarPreview ?? undefined,
        isNinVerified: true,
      });
      switchRole(formData.role === "sell" ? "verified_seller" : "verified_user");
    } catch (err) {
      setStep2Error("NIN verification service error. Please try again.");
      console.error("NIN verification error:", err);
    } finally {
      setIsVerifyingNin(false);
    }
  };

  // Handle Step 3 Address Submission
  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddressError("");

    if (!address.houseNumber.trim()) {
      setAddressError("House or flat number is mandatory.");
      return;
    }
    if (!address.landmark.trim()) {
      setAddressError("Nearest landmark is mandatory for secure physical handover.");
      return;
    }
    if (!address.area.trim()) {
      setAddressError("Area / neighbourhood is mandatory.");
      return;
    }
    if (!address.city.trim()) {
      setAddressError("City / LGA is mandatory.");
      return;
    }
    if (!address.state.trim()) {
      setAddressError("State is mandatory.");
      return;
    }

    if (user?.id) {
      try {
        await updateLiveProfile(user.id, {
          name: formData.name.trim(),
          phone: formData.phone.trim(),
          address,
        });
      } catch (err) {
        console.warn("Failed to sync address to Supabase:", err);
      }
    }

    updateProfile({
      name: formData.name.trim(),
      email: formData.email.trim(),
      phone: formData.phone.trim(),
      avatar: avatarPreview ?? undefined,
      address,
    });
    setStep(4);
  };

  // Handle Step 4 Wallet PIN Setup
  const handleSaveWalletPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setWalletPinError("");

    if (newPin.trim().length !== 4) {
      setWalletPinError("PIN must be exactly 4 digits.");
      return;
    }
    if (newPin !== confirmPin) {
      setWalletPinError("PINs do not match. Please re-enter.");
      return;
    }

    setIsSavingPin(true);
    try {
      if (user?.id) {
        await setLiveWalletPin(user.id, newPin.trim());
      }
      setStep(5);
    } catch (err: any) {
      setWalletPinError(err.message || "Failed to set PIN");
    } finally {
      setIsSavingPin(false);
    }
  };

  return (
    <div className="min-h-[85vh] py-12 px-4 sm:px-6 lg:px-8 flex items-center justify-center bg-[#f5f5f7]">
      <div className="w-full max-w-2xl rounded-[22px] border border-stone-200 bg-white p-6 sm:p-10 space-y-8">
        {/* Brand Logo */}
        <div className="flex justify-center">
          <AkubeLogo variant="on-light" size="lg" href="/" />
        </div>

        {/* Progress Bar (5 Steps) */}
        <div>
          <div className="flex items-center justify-between text-xs font-bold text-stone-500 mb-2">
            <span>Step {step} of 5</span>
            <span className="text-brand-700 font-medium">
              {step === 1 && "Account Info & Marketplace Role"}
              {step === 2 && "Profile Photo & NIN Identity"}
              {step === 3 && "Physical Address & Privacy"}
              {step === 4 && "Set 4-Digit Wallet Security PIN"}
              {step === 5 && "Account Ready!"}
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-stone-100 overflow-hidden">
            <div
              className="h-full bg-brand-700 transition-all duration-300"
              style={{ width: `${(step / 5) * 100}%` }}
            />
          </div>
        </div>

        {/* STEP 1: INFO & ROLE SELECTION */}
        {step === 1 && (
          <form onSubmit={handleProceedToStep2} className="space-y-6">
            <div>
              <h2 className="text-2xl font-semibold text-stone-900 tracking-tight">
                Let&apos;s Get You Set Up
              </h2>
              <p className="text-xs text-stone-500 mt-1">
                Enter your basic contact details and choose how you plan to use Akube9ja. All fields are mandatory.
              </p>
            </div>

            {step1Error && (
              <div className="flex items-start gap-2 rounded-[12px] border border-rose-200 bg-rose-50 px-3.5 py-2.5">
                <Warning className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" weight="fill" />
                <p className="text-xs text-rose-700 font-medium">{step1Error}</p>
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium uppercase tracking-wider text-stone-500 block mb-1">
                  Full Legal Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Babatunde Adeyemi"
                  className="w-full rounded-[14px] border border-stone-200 bg-stone-50 p-3 text-xs font-normal text-stone-900 focus:border-brand-700 focus:outline-none transition-colors"
                />
                <p className="text-[10px] text-stone-400 mt-1">
                  Must match the name on your National Identity Number (NIN).
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium uppercase tracking-wider text-stone-500 block mb-1">
                    Email Address <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="name@example.com"
                    className="w-full rounded-[14px] border border-stone-200 bg-stone-50 p-3 text-xs font-normal text-stone-900 focus:border-brand-700 focus:outline-none transition-colors"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium uppercase tracking-wider text-stone-500 block mb-1">
                    Phone Number <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="08012345678"
                    className="w-full rounded-[14px] border border-stone-200 bg-stone-50 p-3 text-xs font-normal text-stone-900 focus:border-brand-700 focus:outline-none transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-medium uppercase tracking-wider text-stone-500 block mb-2">
                  Select Primary Marketplace Intent <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    { id: "buy", title: "Buy Pre-Owned", icon: ShoppingBag, desc: "Discover verified items with escrow hold" },
                    { id: "sell", title: "Sell Pre-Loved", icon: Tag, desc: "Declutter items with guaranteed payout" },
                    { id: "both", title: "Both Roles", icon: ArrowsClockwise, desc: "Full access to buy and sell freely" },
                  ].map((roleOption) => {
                    const Icon = roleOption.icon;
                    const isSelected = formData.role === roleOption.id;
                    return (
                      <button
                        key={roleOption.id}
                        type="button"
                        onClick={() => setFormData({ ...formData, role: roleOption.id as any })}
                        className={`rounded-[18px] border p-4 text-left transition-all active:scale-[0.98] ${
                          isSelected
                            ? "border-2 border-brand-700 bg-brand-50/50 shadow-sm"
                            : "border-stone-200 hover:bg-stone-50"
                        }`}
                      >
                        <Icon className="h-5 w-5 text-brand-700 mb-2" />
                        <div className="text-xs font-bold text-stone-900">{roleOption.title}</div>
                        <div className="text-[10px] text-stone-500 mt-0.5">{roleOption.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 rounded-full bg-brand-700 py-3.5 text-xs font-medium text-white hover:bg-brand-800 transition-all active:scale-[0.95]"
            >
              <span>Continue to Photo &amp; NIN Verification</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        )}

        {/* STEP 2: PHOTO UPLOAD & MANDATORY NIN VERIFICATION */}
        {step === 2 && (
          <div className="space-y-6">
            <div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-6 w-6 text-brand-700" />
                <h2 className="text-xl font-semibold text-stone-900 tracking-tight">
                  Profile Photo &amp; National Identity Verification
                </h2>
              </div>
              <p className="text-xs text-stone-500 mt-1">
                Mandatory under Nigerian peer-to-peer security rules.
              </p>
            </div>

            {step2Error && (
              <div className="flex items-start gap-2 rounded-[12px] border border-rose-200 bg-rose-50 px-3.5 py-2.5">
                <Warning className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" weight="fill" />
                <p className="text-xs text-rose-700 font-medium">{step2Error}</p>
              </div>
            )}

            {/* Profile Photo Upload Requirement (Stored on Cloudinary) */}
            <div className="rounded-[18px] border border-stone-200 bg-stone-50 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-stone-900">
                    Mandatory: Clear Face Photo <span className="text-rose-500">*</span>
                  </h4>
                  <p className="text-[11px] text-stone-500">
                    Uploaded securely to Cloudinary for identity verification during physical collection.
                  </p>
                </div>
                <ShimmerBadge text="Mandatory" variant="terracotta" />
              </div>

              <div className="flex items-center gap-4 pt-1">
                <div className="relative h-16 w-16 rounded-[14px] overflow-hidden bg-stone-200 border-2 border-brand-700 shrink-0">
                  {avatarPreview ? (
                    <img src={avatarPreview} alt="Preview" className="h-full w-full object-cover" />
                  ) : (
                    <InitialsAvatar name={formData.name || user?.name || "User"} size="lg" className="h-16 w-16" />
                  )}
                  {isUploadingPhoto && (
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center text-[10px] text-white font-medium">
                      Saving...
                    </div>
                  )}
                </div>
                <div>
                  <label className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 bg-white px-3.5 py-2 text-xs font-medium text-stone-800 active:scale-[0.95] cursor-pointer hover:bg-stone-100 transition-colors">
                    <UploadSimple weight="bold" className="h-4 w-4 text-brand-700" />
                    <span>{isUploadingPhoto ? "Uploading to Cloudinary..." : "Upload New Photo"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={isUploadingPhoto}
                      className="hidden"
                      onChange={handleAvatarFileChange}
                    />
                  </label>
                  <p className="text-[10px] text-stone-400 mt-1">JPG or PNG, max 5MB.</p>
                </div>
              </div>
            </div>

            {/* NIN Input Form */}
            {ninVerified ? (
              <div className="rounded-[18px] border border-emerald-200 bg-emerald-50/70 p-6 text-center space-y-3">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                  <CheckCircle weight="fill" className="h-7 w-7" />
                </div>
                <h3 className="text-base font-semibold text-stone-900 tracking-tight">
                  NIN Identity Verified!
                </h3>
                <p className="text-xs text-stone-600">
                  Legal name <strong>{formData.name}</strong> is now verified and locked as immutable.
                </p>
                <div className="pt-2">
                  <button
                    onClick={() => setStep(3)}
                    className="inline-flex items-center gap-2 rounded-full bg-brand-700 px-6 py-2.5 text-xs font-medium text-white hover:bg-brand-800 transition-all active:scale-[0.95]"
                  >
                    <span>Proceed to Address Settings</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleVerifyNin} className="space-y-4">
                <div className="rounded-[18px] border border-stone-200 bg-stone-50 p-4 text-xs text-stone-600 space-y-1.5">
                  <div className="font-bold text-stone-900 flex items-center gap-1.5">
                    <Lock className="h-4 w-4 text-brand-700" />
                    <span>Important Legal Policy</span>
                  </div>
                  <p className="text-[11px] text-stone-500 leading-relaxed">
                    Once your NIN is authenticated, your legal name becomes <strong>immutable</strong> and cannot be altered. Your 11-digit NIN is encrypted and <strong>never displayed in public</strong>.
                  </p>
                </div>

                <div>
                  <label className="text-xs font-medium uppercase tracking-wider text-stone-500 block mb-1">
                    Enter Your 11-Digit NIN <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    maxLength={11}
                    required
                    placeholder="e.g. 58219401823"
                    value={ninNumber}
                    onChange={(e) => {
                      setNinNumber(e.target.value.replace(/\D/g, ""));
                      setStep2Error("");
                    }}
                    className="w-full text-center text-xl font-mono font-semibold tracking-widest rounded-[14px] border border-stone-300 bg-white py-3 text-stone-900 focus:border-brand-700 focus:outline-none"
                  />
                  <p className="text-[10px] text-stone-400 mt-1 text-center">
                    Dial *346# on your registered SIM to retrieve your NIN.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={ninNumber.length !== 11 || isVerifyingNin || isUploadingPhoto}
                  className="w-full flex items-center justify-center gap-2 rounded-full bg-brand-700 py-3.5 text-xs font-medium text-white hover:bg-brand-800 disabled:opacity-40 transition-all active:scale-[0.95]"
                >
                  {isVerifyingNin ? (
                    <span>Authenticating National Identity...</span>
                  ) : (
                    <>
                      <ShieldCheck className="h-4 w-4" />
                      <span>Verify NIN &amp; Lock Legal Identity</span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        )}

        {/* STEP 3: PHYSICAL ADDRESS ENTRY (STRICT PRIVACY RULES) */}
        {step === 3 && (
          <form onSubmit={handleSaveAddress} className="space-y-6">
            <div>
              <div className="flex items-center gap-2">
                <MapPin className="h-6 w-6 text-brand-700" />
                <h2 className="text-xl font-semibold text-stone-900 tracking-tight">
                  Your Address &amp; Handover Location
                </h2>
              </div>
              <p className="text-xs text-stone-500 mt-1">
                Enter your physical location. Crucial privacy guarantee: Only Area, City, and State are ever visible in public. All fields are mandatory.
              </p>
            </div>

            {addressError && (
              <div className="flex items-start gap-2 rounded-[12px] border border-rose-200 bg-rose-50 px-3.5 py-2.5">
                <Warning className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" weight="fill" />
                <p className="text-xs text-rose-700 font-medium">{addressError}</p>
              </div>
            )}

            {/* Privacy Alert Box */}
            <div className="rounded-[18px] border border-brand-200 bg-brand-50/60 p-4 text-xs text-brand-900 space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <Lock className="h-4 w-4 text-brand-700" />
                <span>Strict Address Privacy Rule</span>
              </div>
              <p className="text-[11px] text-brand-800/80 leading-relaxed">
                Your <strong>House Number</strong> and <strong>Landmark</strong> are strictly private. They will <strong>NEVER</strong> be displayed on your public profile or listings.
              </p>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* House Number (PRIVATE) */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-medium uppercase tracking-wider text-stone-500">
                      House / Flat Number <span className="text-rose-500">*</span>
                    </label>
                    <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded">
                      Private
                    </span>
                  </div>
                  <input
                    type="text"
                    required
                    placeholder="e.g. No. 14B or Flat 2"
                    value={address.houseNumber}
                    onChange={(e) => {
                      setAddress({ ...address, houseNumber: e.target.value });
                      setAddressError("");
                    }}
                    className="w-full rounded-[14px] border border-stone-200 bg-stone-50 p-2.5 text-xs font-normal text-stone-900 focus:border-brand-700 focus:outline-none transition-colors"
                  />
                </div>

                {/* Landmark (PRIVATE) */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-medium uppercase tracking-wider text-stone-500">
                      Nearest Landmark <span className="text-rose-500">*</span>
                    </label>
                    <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded">
                      Private
                    </span>
                  </div>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Near Slot Building"
                    value={address.landmark}
                    onChange={(e) => {
                      setAddress({ ...address, landmark: e.target.value });
                      setAddressError("");
                    }}
                    className="w-full rounded-[14px] border border-stone-200 bg-stone-50 p-2.5 text-xs font-normal text-stone-900 focus:border-brand-700 focus:outline-none transition-colors"
                  />
                </div>
              </div>

              {/* Area (PUBLIC) */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium uppercase tracking-wider text-stone-500">
                    Area / Neighbourhood <span className="text-rose-500">*</span>
                  </label>
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                    Shown Publicly
                  </span>
                </div>
                <input
                  type="text"
                  required
                  placeholder="e.g. Computer Village, Lekki Phase 1, Bodija"
                  value={address.area}
                  onChange={(e) => {
                    setAddress({ ...address, area: e.target.value });
                    setAddressError("");
                  }}
                  className="w-full rounded-[14px] border border-stone-200 bg-stone-50 p-2.5 text-xs font-normal text-stone-900 focus:border-brand-700 focus:outline-none transition-colors"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* City (PUBLIC) */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-medium uppercase tracking-wider text-stone-500">
                      City / LGA <span className="text-rose-500">*</span>
                    </label>
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                      Shown Publicly
                    </span>
                  </div>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Ikeja, Ibadan, Port Harcourt"
                    value={address.city}
                    onChange={(e) => {
                      setAddress({ ...address, city: e.target.value });
                      setAddressError("");
                    }}
                    className="w-full rounded-[14px] border border-stone-200 bg-stone-50 p-2.5 text-xs font-normal text-stone-900 focus:border-brand-700 focus:outline-none transition-colors"
                  />
                </div>

                {/* State (PUBLIC DROPDOWN) */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-medium uppercase tracking-wider text-stone-500">
                      State (Dropdown) <span className="text-rose-500">*</span>
                    </label>
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                      Shown Publicly
                    </span>
                  </div>
                  <select
                    value={address.state}
                    onChange={(e) => setAddress({ ...address, state: e.target.value })}
                    className="w-full rounded-[14px] border border-stone-200 bg-stone-50 p-2.5 text-xs font-normal text-stone-800 focus:outline-none focus:border-brand-700"
                  >
                    {NIGERIAN_STATES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 rounded-full bg-brand-700 py-3.5 text-xs font-medium text-white hover:bg-brand-800 transition-all active:scale-[0.95]"
            >
              <span>Save Address &amp; Continue to Wallet PIN</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        )}

        {/* STEP 4: SETUP 4-DIGIT WALLET PIN */}
        {step === 4 && (
          <form onSubmit={handleSaveWalletPin} className="space-y-6">
            <div className="text-center max-w-md mx-auto space-y-2">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-100 text-brand-700">
                <Key weight="bold" className="h-7 w-7" />
              </div>
              <h2 className="text-2xl font-semibold text-stone-900 tracking-tight">
                Set Your 4-Digit Wallet PIN
              </h2>
              <p className="text-xs text-stone-500 max-w-sm mx-auto">
                This security PIN is required to authorize escrow payments, sign transactions, and withdraw earnings.
              </p>
            </div>

            <div className="max-w-xs mx-auto space-y-4">
              <div>
                <label className="text-xs font-medium uppercase tracking-wider text-stone-500 block text-center mb-1">
                  Create 4-Digit PIN <span className="text-rose-500">*</span>
                </label>
                <input
                  type="password"
                  maxLength={4}
                  required
                  autoFocus
                  placeholder="••••"
                  value={newPin}
                  onChange={(e) => {
                    setNewPin(e.target.value.replace(/\D/g, ""));
                    setWalletPinError("");
                  }}
                  className="w-full text-center text-3xl font-mono font-semibold tracking-widest rounded-[14px] border border-stone-300 py-2.5 text-stone-900 focus:border-brand-700 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-medium uppercase tracking-wider text-stone-500 block text-center mb-1">
                  Confirm 4-Digit PIN <span className="text-rose-500">*</span>
                </label>
                <input
                  type="password"
                  maxLength={4}
                  required
                  placeholder="••••"
                  value={confirmPin}
                  onChange={(e) => {
                    setConfirmPin(e.target.value.replace(/\D/g, ""));
                    setWalletPinError("");
                  }}
                  className="w-full text-center text-3xl font-mono font-semibold tracking-widest rounded-[14px] border border-stone-300 py-2.5 text-stone-900 focus:border-brand-700 focus:outline-none"
                />
              </div>

              {walletPinError && (
                <div className="rounded-[14px] bg-rose-50 border border-rose-200 p-2.5 text-xs text-rose-700 font-bold text-center">
                  {walletPinError}
                </div>
              )}

              <button
                type="submit"
                disabled={newPin.length !== 4 || confirmPin.length !== 4 || isSavingPin}
                className="w-full flex items-center justify-center gap-2 rounded-full bg-brand-700 py-3.5 text-xs font-medium text-white hover:bg-brand-800 disabled:opacity-40 transition-all active:scale-[0.95]"
              >
                <span>{isSavingPin ? "Saving Wallet PIN..." : "Save Wallet PIN & Finish Setup"}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </form>
        )}

        {/* STEP 5: WELCOME & FIRST VALUE */}
        {step === 5 && (
          <div className="text-center space-y-6">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand-100 text-brand-700">
              <Sparkle weight="bold" className="h-8 w-8" />
            </div>

            <div className="space-y-2">
              <h2 className="text-2xl font-semibold text-stone-900 tracking-tight">
                Welcome to Akube9ja, {formData.name}!
              </h2>
              <p className="text-xs text-stone-500 max-w-md mx-auto">
                Your account is verified, your profile photo is stored securely on Cloudinary, and your escrow wallet is ready.
              </p>
            </div>

            {/* Public Profile Preview Card */}
            <div className="rounded-[18px] border border-stone-200 bg-stone-50 p-5 max-w-sm mx-auto space-y-3 text-left">
              <div className="text-[10px] font-bold uppercase tracking-wider text-stone-400">
                Your Public Profile Preview:
              </div>

              <div className="flex items-center gap-3">
                <div className="relative h-12 w-12 rounded-[12px] overflow-hidden bg-stone-200 border border-brand-700 shrink-0">
                  {avatarPreview ? (
                    <img src={avatarPreview} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <InitialsAvatar name={formData.name || user?.name || "User"} size="md" className="h-12 w-12" />
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h4 className="text-xs font-bold text-stone-900">{formData.name}</h4>
                    <ShimmerBadge text="NIN Verified" variant="emerald" />
                  </div>
                  <div className="text-[11px] text-stone-600 mt-0.5 flex items-center gap-1">
                    <MapPin className="h-3 w-3 text-stone-500 shrink-0" />
                    <span>{formatPublicLocation(address)}</span>
                  </div>
                </div>
              </div>

              <div className="rounded-[14px] border border-stone-200 bg-white p-2.5 text-[10px] text-stone-500 flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                <span>House number ({address.houseNumber}) and landmark ({address.landmark}) are kept confidential.</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Link
                href="/dashboard"
                className="flex-1 flex items-center justify-center gap-2 rounded-full bg-brand-700 py-3.5 text-xs font-medium text-white hover:bg-brand-800 transition-all active:scale-[0.95]"
              >
                <span>Go to My Dashboard</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/marketplace"
                className="flex-1 flex items-center justify-center gap-2 rounded-full border border-stone-300 bg-white py-3.5 text-xs font-medium text-stone-800 hover:bg-stone-50 transition-all active:scale-[0.95]"
              >
                <span>Browse Pre-Loved Marketplace</span>
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
