"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Cookie, ShieldCheck, X } from "@phosphor-icons/react";

export function CookieConsent() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // Check if user has already given cookie consent
    const storedConsent = localStorage.getItem("akube9ja_cookie_consent");
    if (!storedConsent) {
      // Small timeout to allow page layout to settle smoothly
      const timer = setTimeout(() => {
        setIsVisible(true);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleAccept = (choice: "all" | "essential") => {
    localStorage.setItem("akube9ja_cookie_consent", choice);
    setIsVisible(false);
  };

  if (!isVisible) return null;

  return (
    <aside
      aria-label="Cookie Consent Banner"
      className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:bottom-6 sm:max-w-md z-50 animate-in fade-in slide-in-from-bottom-5 duration-300"
    >
      <div className="rounded-[22px] border border-stone-200/90 bg-white/95 backdrop-blur-md p-5 sm:p-6 shadow-[0_16px_40px_-12px_rgba(0,0,0,0.18)] space-y-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-700 ring-4 ring-brand-50/50">
            <Cookie weight="bold" className="h-5 w-5" />
          </div>
          <div className="flex-1 space-y-1">
            <h4 className="text-sm font-bold text-stone-900 flex items-center gap-1.5">
              <span>Your Privacy &amp; Escrow Security</span>
            </h4>
            <p className="text-xs text-stone-600 leading-relaxed font-normal">
              We use essential cookies for secure sessions, fraud prevention, and NDPA compliance. We never sell your personal data.
            </p>
          </div>
          <button
            onClick={() => handleAccept("essential")}
            className="text-stone-400 hover:text-stone-700 p-1 rounded-lg transition-colors"
            title="Dismiss"
          >
            <X weight="bold" className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-2 pt-1 border-t border-stone-100">
          <button
            onClick={() => handleAccept("all")}
            className="w-full sm:flex-1 rounded-xl bg-brand-700 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-brand-800 transition-colors"
          >
            Accept All
          </button>
          <button
            onClick={() => handleAccept("essential")}
            className="w-full sm:flex-1 rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-xs font-semibold text-stone-700 hover:bg-stone-100 transition-colors"
          >
            Essential Only
          </button>
        </div>

        <div className="text-[11px] text-stone-400 text-center">
          Learn more in our{" "}
          <Link href="/privacy" className="font-bold underline text-brand-700 hover:text-brand-900">
            Privacy Policy
          </Link>{" "}
          &amp;{" "}
          <Link href="/terms" className="font-bold underline text-brand-700 hover:text-brand-900">
            Terms of Service
          </Link>
          .
        </div>
      </div>
    </aside>
  );
}


