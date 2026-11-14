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
  ShieldCheck
} from "@phosphor-icons/react";
import { useAuth } from "@/context/AuthContext";

export default function SignupPage() {
  const router = useRouter();
  const { signup } = useAuth();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    consent: false, // Mandatory: must be unchecked by default
  });
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.consent) return;

    setIsLoading(true);

    setTimeout(() => {
      signup({
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
      });
      setIsLoading(false);
      // Direct transition to the 5-step Onboarding flow
      router.push("/onboarding");
    }, 400);
  };

  return (
    <div className="min-h-[85vh] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      {/* Centered Payce-style card */}
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-700 text-white font-black text-xl shadow-md group-hover:bg-brand-800 transition-colors">
              A
            </div>
            <span className="text-2xl font-brand font-black tracking-tight text-stone-900">
              Akube<span className="text-brand-700">9ja</span>
            </span>
          </Link>
        </div>

        <h2 className="mt-6 text-center text-2xl sm:text-3xl font-black tracking-tight text-stone-900">
          Create an Account
        </h2>
        <p className="mt-1 text-center text-xs text-stone-500">
          Buy and sell pre-loved and fairly used items with escrow security
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 sm:px-10 rounded-3xl border border-stone-200 shadow-xl space-y-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-stone-500 block mb-1">
                Full Legal Name
              </label>
              <div className="relative flex items-center">
                <User weight="bold" className="absolute left-3.5 h-4 w-4 text-stone-400" />
                <input
                  type="text"
                  required
                  placeholder="e.g. Babatunde Adeyemi"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 py-2.5 pl-10 pr-4 text-xs font-semibold text-stone-900 focus:border-brand-700 focus:bg-white focus:outline-none"
                />
              </div>
              <p className="text-[10px] text-stone-400 mt-1">
                Must match your National Identity Number (NIN).
              </p>
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-stone-500 block mb-1">
                Email Address
              </label>
              <div className="relative flex items-center">
                <EnvelopeSimple weight="bold" className="absolute left-3.5 h-4 w-4 text-stone-400" />
                <input
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 py-2.5 pl-10 pr-4 text-xs font-semibold text-stone-900 focus:border-brand-700 focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-stone-500 block mb-1">
                Phone Number
              </label>
              <div className="relative flex items-center">
                <Phone weight="bold" className="absolute left-3.5 h-4 w-4 text-stone-400" />
                <input
                  type="tel"
                  required
                  placeholder="08012345678"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 py-2.5 pl-10 pr-4 text-xs font-semibold text-stone-900 focus:border-brand-700 focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-stone-500 block mb-1">
                Create Password
              </label>
              <div className="relative flex items-center">
                <Lock weight="bold" className="absolute left-3.5 h-4 w-4 text-stone-400" />
                <input
                  type="password"
                  required
                  placeholder="Minimum 8 characters"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 py-2.5 pl-10 pr-4 text-xs font-semibold text-stone-900 focus:border-brand-700 focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {/* Mandatory Terms & Privacy Checkbox */}
            <div className="rounded-2xl border border-stone-200 bg-stone-50/60 p-3.5 pt-3">
              <label className="flex items-start gap-2.5 text-xs text-stone-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  required
                  checked={formData.consent}
                  onChange={(e) => setFormData({ ...formData, consent: e.target.checked })}
                  className="mt-0.5 h-4 w-4 rounded border-stone-300 text-brand-700 accent-brand-700 focus:ring-brand-600"
                />
                <span className="leading-snug">
                  I have read and agree to the{" "}
                  <Link href="/terms" target="_blank" className="font-bold underline text-brand-700 hover:text-brand-900">
                    Terms of Service
                  </Link>{" "}
                  and{" "}
                  <Link href="/privacy" target="_blank" className="font-bold underline text-brand-700 hover:text-brand-900">
                    Privacy Policy
                  </Link>
                  , and consent to official identity verification.
                </span>
              </label>
            </div>

            <button
              type="submit"
              disabled={isLoading || !formData.consent}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-brand-700 py-3 text-xs font-bold text-white shadow-md hover:bg-brand-800 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
            >
              <span>{isLoading ? "Starting Onboarding..." : "Continue to Verification"}</span>
              <ArrowRight weight="bold" className="h-4 w-4" />
            </button>
          </form>

          <div className="text-center text-xs text-stone-500 pt-2 border-t border-stone-100">
            Already have an account?{" "}
            <Link href="/login" className="font-bold text-brand-700 hover:underline">
              Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
