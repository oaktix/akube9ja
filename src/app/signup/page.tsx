"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Lock,
  EnvelopeSimple,
  User,
  Phone,
  ArrowRight,
  ShieldCheck,
  Eye,
  EyeSlash,
  Warning,
  CheckCircle,
} from "@phosphor-icons/react";
import { useAuth } from "@/context/AuthContext";
import { AkubeLogo } from "@/components/ui/AkubeLogo";
import { isNigerianMobile } from "@/lib/phone";
import { OtpInput } from "@/components/ui/OtpInput";

export default function SignupPage() {
  const router = useRouter();
  const { signup, verifyPhoneOtp } = useAuth();

  const [step, setStep] = useState<"form" | "otp">("form");

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    consent: false,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [fieldError, setFieldError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // OTP step state
  const [otpData, setOtpData] = useState({ code: "" });
  const [otpError, setOtpError] = useState("");
  const [otpLoading, setOtpLoading] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpPhone, setOtpPhone] = useState("");
  const [resendEnabled, setResendEnabled] = useState(false);
  const [resendSeconds, setResendSeconds] = useState(30);

  const update = (field: string, value: string | boolean) =>
    setFormData((prev) => ({ ...prev, [field]: value }));

  // Resend countdown timer (starts only after OTP has been sent)
  const startResendTimer = () => {
    setResendSeconds(30);
    setResendEnabled(false);
    const timer = setInterval(() => {
      setResendSeconds((prev) => {
        if (prev <= 1) {
          setResendEnabled(true);
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldError("");

    // Client-side validation
    if (formData.name.trim().split(" ").length < 2) {
      setFieldError("Please enter your full legal name (first and last name).");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      setFieldError("Enter a valid email address.");
      return;
    }
    if (!isNigerianMobile(formData.phone)) {
      setFieldError("Enter a valid Nigerian phone number (10–11 digits).");
      return;
    }
    if (formData.password.length < 8) {
      setFieldError("Password must be at least 8 characters.");
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      setFieldError("Passwords do not match.");
      return;
    }
    if (!formData.consent) {
      setFieldError("You must accept the Terms and Privacy Policy to continue.");
      return;
    }

    setIsLoading(true);
    try {
      const res = await signup({
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        password: formData.password,
      });
      setIsLoading(false);

      if (!res.success) {
        setFieldError(res.error || "Registration failed. Please check your details.");
        return;
      }

      setOtpPhone(formData.phone.trim());
      setStep("otp");
      // Do NOT auto-start timer — show "Send OTP" button first
    } catch (err: any) {
      setIsLoading(false);
      setFieldError(err?.message || "Registration failed. Please try again.");
    }
  };

  const handleSendOtp = async () => {
    setOtpError("");
    setOtpLoading(true);
    try {
      const res = await fetch("/api/auth/send-phone-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: otpPhone, name: formData.name.trim() }),
      });
      const data = await res.json();
      setOtpLoading(false);
      if (!res.ok || !data.success) {
        setOtpError(data.error || "Failed to send verification code.");
        return;
      }
      setOtpSent(true);
      startResendTimer();
    } catch (err: any) {
      setOtpLoading(false);
      setOtpError(err?.message || "Failed to send code.");
    }
  };

  const handleResendOtp = async () => {
    setOtpError("");
    setOtpLoading(true);
    try {
      const res = await fetch("/api/auth/send-phone-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: otpPhone, name: formData.name.trim() }),
      });
      const data = await res.json();
      setOtpLoading(false);
      if (!res.ok || !data.success) {
        setOtpError(data.error || "Failed to resend verification code.");
        return;
      }
      setResendEnabled(false);
      setResendSeconds(30);
      startResendTimer();
    } catch (err: any) {
      setOtpLoading(false);
      setOtpError(err?.message || "Failed to resend code.");
    }
  };

  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setOtpError("");

    if (!/^\d{6}$/.test(otpData.code.trim())) {
      setOtpError("Please enter a valid 6-digit code.");
      return;
    }

    setOtpLoading(true);
    try {
      const res = await verifyPhoneOtp({ phone: otpPhone, code: otpData.code.trim() });
      setOtpLoading(false);
      if (!res.success) {
        setOtpError(res.error || "Verification failed. Please try again.");
        return;
      }
      router.push("/onboarding");
    } catch (err: any) {
      setOtpLoading(false);
      setOtpError(err?.message || "Verification failed. Please try again.");
    }
  };

  return (
    <div className="min-h-[85vh] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 bg-[#f5f5f7]">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center">
          <AkubeLogo variant="on-light" size="lg" href="/" />
        </div>
        <h2 className="mt-6 text-center text-2xl sm:text-3xl font-semibold tracking-tight text-stone-900">
          {step === "form" ? "Create an Account" : "Verify Phone Number"}
        </h2>
        <p className="mt-1 text-center text-xs text-stone-500">
          Buy and sell pre-loved and fairly used items with escrow security
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 sm:px-10 rounded-[22px] border border-stone-200 space-y-5">

          {step === "form" && (
            <>
              {fieldError && (
                <div className="flex items-start gap-2 rounded-[12px] border border-rose-200 bg-rose-50 px-3.5 py-2.5">
                  <Warning className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" weight="fill" />
                  <p className="text-xs text-rose-700 font-medium">{fieldError}</p>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Full Name */}
                <div>
                  <label className="text-xs font-medium uppercase tracking-wider text-stone-500 block mb-1">
                    Full Legal Name <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative flex items-center">
                    <User weight="bold" className="absolute left-3.5 h-4 w-4 text-stone-400" />
                    <input
                      type="text"
                      required
                      autoComplete="name"
                      placeholder="e.g. Babatunde Adeyemi"
                      value={formData.name}
                      onChange={(e) => update("name", e.target.value)}
                      className="w-full rounded-full border border-stone-200 bg-stone-50 py-2.5 pl-10 pr-4 text-xs text-stone-900 focus:border-brand-700 focus:bg-white focus:outline-none transition-colors"
                    />
                  </div>
                  <p className="text-[10px] text-stone-400 mt-1 pl-1">
                    Must match your National Identity Number (NIN).
                  </p>
                </div>

                {/* Email (optional) */}
                <div>
                  <label className="text-xs font-medium uppercase tracking-wider text-stone-500 block mb-1">
                    Email Address
                  </label>
                  <div className="relative flex items-center">
                    <EnvelopeSimple weight="bold" className="absolute left-3.5 h-4 w-4 text-stone-400" />
                    <input
                      type="email"
                      autoComplete="email"
                      placeholder="name@example.com (optional)"
                      value={formData.email}
                      onChange={(e) => update("email", e.target.value)}
                      className="w-full rounded-full border border-stone-200 bg-stone-50 py-2.5 pl-10 pr-4 text-xs text-stone-900 focus:border-brand-700 focus:bg-white focus:outline-none transition-colors"
                    />
                  </div>
                  <p className="text-[10px] text-stone-400 mt-1 pl-1">
                    Optional. We verify your identity via WhatsApp instead.
                  </p>
                </div>

                {/* Phone */}
                <div>
                  <label className="text-xs font-medium uppercase tracking-wider text-stone-500 block mb-1">
                    Phone Number <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative flex items-center">
                    <Phone weight="bold" className="absolute left-3.5 h-4 w-4 text-stone-400" />
                    <input
                      type="tel"
                      required
                      autoComplete="tel"
                      placeholder="08012345678"
                      value={formData.phone}
                      onChange={(e) => update("phone", e.target.value)}
                      className="w-full rounded-full border border-stone-200 bg-stone-50 py-2.5 pl-10 pr-4 text-xs text-stone-900 focus:border-brand-700 focus:bg-white focus:outline-none transition-colors"
                    />
                  </div>
                  <p className="text-[10px] text-stone-400 mt-1 pl-1">
                    A 6-digit verification code will be sent to this number via WhatsApp.
                  </p>
                </div>

                {/* Password */}
                <div>
                  <label className="text-xs font-medium uppercase tracking-wider text-stone-500 block mb-1">
                    Create Password <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative flex items-center">
                    <Lock weight="bold" className="absolute left-3.5 h-4 w-4 text-stone-400" />
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={8}
                      autoComplete="new-password"
                      placeholder="••••••••••••"
                      value={formData.password}
                      onChange={(e) => update("password", e.target.value)}
                      className="w-full rounded-full border border-stone-200 bg-stone-50 py-2.5 pl-10 pr-10 text-xs text-stone-900 focus:border-brand-700 focus:bg-white focus:outline-none transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 text-stone-400 hover:text-stone-700 transition-colors"
                      tabIndex={-1}
                    >
                      {showPassword
                        ? <EyeSlash weight="bold" className="h-4 w-4" />
                        : <Eye weight="bold" className="h-4 w-4" />}
                    </button>
                  </div>
                  <p className="text-[10px] text-stone-400 mt-1 pl-1">
                    Minimum 8 characters.
                  </p>
                </div>

                {/* Confirm Password */}
                <div>
                  <label className="text-xs font-medium uppercase tracking-wider text-stone-500 block mb-1">
                    Confirm Password <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative flex items-center">
                    <Lock weight="bold" className="absolute left-3.5 h-4 w-4 text-stone-400" />
                    <input
                      type={showConfirm ? "text" : "password"}
                      required
                      minLength={8}
                      autoComplete="new-password"
                      placeholder="••••••••••••"
                      value={formData.confirmPassword}
                      onChange={(e) => update("confirmPassword", e.target.value)}
                      className="w-full rounded-full border border-stone-200 bg-stone-50 py-2.5 pl-10 pr-10 text-xs text-stone-900 focus:border-brand-700 focus:bg-white focus:outline-none transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm(!showConfirm)}
                      className="absolute right-3.5 text-stone-400 hover:text-stone-700 transition-colors"
                      tabIndex={-1}
                    >
                      {showConfirm
                        ? <EyeSlash weight="bold" className="h-4 w-4" />
                        : <Eye weight="bold" className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {/* Consent checkbox */}
                <div className="rounded-[14px] border border-stone-200 bg-stone-50/60 p-3.5 pt-3">
                  <label className="flex items-start gap-2.5 text-xs text-stone-700 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      required
                      checked={formData.consent}
                      onChange={(e) => update("consent", e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-stone-300 text-brand-700 accent-brand-700 focus:ring-brand-600"
                    />
                    <span className="leading-snug">
                      I have read and agree to the{" "}
                      <Link
                        href="/terms"
                        target="_blank"
                        className="font-semibold underline text-brand-700 hover:text-brand-900"
                      >
                        Terms of Service
                      </Link>{" "}
                      and{" "}
                      <Link
                        href="/privacy"
                        target="_blank"
                        className="font-semibold underline text-brand-700 hover:text-brand-900"
                      >
                        Privacy Policy
                      </Link>
                      , and consent to official identity verification.{" "}
                      <span className="text-rose-500 font-semibold">*</span>
                    </span>
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={isLoading || !formData.consent}
                  className="w-full flex items-center justify-center gap-2 rounded-full bg-[#1d1d1f] py-3 text-xs font-semibold text-white hover:bg-black disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.98] transition-all"
                >
                  <span>{isLoading ? "Creating Account..." : "Continue to Verification"}</span>
                  <ArrowRight weight="bold" className="h-4 w-4" />
                </button>
              </form>

              {/* Security note */}
              <div className="flex items-center gap-2 rounded-[12px] bg-stone-50 border border-stone-100 px-3.5 py-2.5">
                <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                <p className="text-[11px] text-stone-500 leading-relaxed">
                  Your account is protected by CBN-compliant escrow and mandatory NIN verification.
                </p>
              </div>

              <div className="text-center text-xs text-stone-500 pt-1 border-t border-stone-100">
                Already have an account?{" "}
                <Link href="/login" className="font-semibold text-brand-700 hover:underline">
                  Sign In
                </Link>
              </div>
            </>
          )}

          {step === "otp" && (
            <>
              <div className="flex items-start gap-2 rounded-[12px] border border-brand-100 bg-brand-50 px-3.5 py-2.5">
                <Phone weight="bold" className="h-4 w-4 text-brand-700 shrink-0 mt-0.5" />
                <p className="text-xs text-brand-800 font-medium">
                  {otpSent ? (
                    <>
                      A 6-digit verification code has been sent to{" "}
                      <strong className="font-mono font-semibold">{otpPhone}</strong> via WhatsApp.
                    </>
                  ) : (
                    <>
                      We will send a 6-digit verification code to{" "}
                      <strong className="font-mono font-semibold">{otpPhone}</strong> via WhatsApp.
                    </>
                  )}
                </p>
              </div>

              {otpError && (
                <div className="flex items-start gap-2 rounded-[12px] border border-rose-200 bg-rose-50 px-3.5 py-2.5">
                  <Warning className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" weight="fill" />
                  <p className="text-xs text-rose-700 font-medium">{otpError}</p>
                </div>
              )}

              {!otpSent ? (
                <div className="space-y-3">
                  <p className="text-[10px] text-stone-500 text-center">
                    Tap below to send your verification code via WhatsApp.
                  </p>
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    disabled={otpLoading}
                    className="w-full flex items-center justify-center gap-2 rounded-full bg-brand-700 py-3 text-xs font-semibold text-white hover:bg-brand-800 disabled:opacity-40 active:scale-[0.98] transition-all"
                  >
                    <span>{otpLoading ? "Sending..." : "Send OTP via WhatsApp"}</span>
                    <ArrowRight weight="bold" className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <>
                  <form onSubmit={handleOtpSubmit} className="space-y-4">
                    <div>
                      <label className="text-xs font-medium uppercase tracking-wider text-stone-500 block mb-1">
                        Verification Code <span className="text-rose-500">*</span>
                      </label>
                      <OtpInput
                        value={otpData.code}
                        onChange={(v) => setOtpData({ code: v })}
                      />
                      <p className="text-[10px] text-stone-400 mt-2 text-center">
                        Code expires in 10 minutes.
                      </p>
                    </div>

                    <button
                      type="submit"
                      disabled={otpLoading || otpData.code.length < 6}
                      className="w-full flex items-center justify-center gap-2 rounded-full bg-[#1d1d1f] py-3 text-xs font-semibold text-white hover:bg-black disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.98] transition-all"
                    >
                      <span>{otpLoading ? "Verifying..." : "Verify & Continue"}</span>
                      <ArrowRight weight="bold" className="h-4 w-4" />
                    </button>
                  </form>

                  <div className="flex items-center justify-between text-[11px] text-stone-500 mt-2">
                    {!resendEnabled && (
                      <span>Resend code in {resendSeconds}s</span>
                    )}
                    {resendEnabled && (
                      <button
                        type="button"
                        onClick={handleResendOtp}
                        disabled={otpLoading}
                        className="text-xs font-semibold text-brand-700 hover:text-brand-900 underline hover:no-underline disabled:opacity-50"
                      >
                        Resend code
                      </button>
                    )}
                  </div>
                </>
              )}

              <div className="text-center text-xs text-stone-500 pt-3 border-t border-stone-100">
                <Link
                  href="/signup"
                  onClick={(e) => {
                    e.preventDefault();
                    setStep("form");
                  }}
                  className="font-semibold text-brand-700 hover:underline"
                >
                  Back &amp; edit details
                </Link>
              </div>
            </>
          )}

        </div>
      </div>
    </div>
  );
}
