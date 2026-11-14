"use client";

import Link from "next/link";
import { 
  ShieldCheck, 
  Lock, 
  EyeSlash, 
  CheckCircle, 
  FileText, 
  ArrowLeft,
  UserCheck,
  EnvelopeSimple
} from "@phosphor-icons/react";

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-stone-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        {/* Back navigation */}
        <div className="mb-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-600 hover:text-brand-700 transition-colors"
          >
            <ArrowLeft weight="bold" className="h-4 w-4" />
            <span>Back to Home</span>
          </Link>
        </div>

        {/* Header */}
        <div className="rounded-3xl border border-stone-200 bg-white p-8 sm:p-12 shadow-sm space-y-4 mb-8">
          <div className="inline-flex items-center gap-2 rounded-full bg-brand-50 border border-brand-200 px-3 py-1 text-xs font-bold text-brand-800">
            <ShieldCheck weight="fill" className="h-4 w-4 text-brand-700" />
            <span>NDPA 2023 Compliant &bull; Effective November 2026</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-brand font-black text-stone-900 tracking-tight">
            Privacy Policy
          </h1>
          <p className="text-sm text-stone-600 leading-relaxed max-w-3xl">
            At Akube9ja Marketplace Limited (&quot;Akube9ja&quot;, &quot;we&quot;, &quot;our&quot;, or &quot;us&quot;), we take your personal data and financial privacy seriously. This Privacy Policy details how we collect, process, safeguard, and disclose your personal data in accordance with the <strong>Nigeria Data Protection Act (NDPA) 2023</strong> and guidelines issued by the Nigeria Data Protection Commission (NDPC).
          </p>
        </div>

        {/* Policy Sections */}
        <div className="space-y-6 text-stone-800 text-sm leading-relaxed">
          {/* Section 1 */}
          <div className="rounded-3xl border border-stone-200 bg-white p-6 sm:p-8 shadow-xs space-y-3">
            <h2 className="text-lg font-bold text-stone-900 flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-stone-100 text-stone-800 text-xs font-black">
                01
              </span>
              <span>Information We Collect</span>
            </h2>
            <p>
              To provide a safe, fraud-free marketplace for pre-loved and fairly used items, we collect specific categories of personal data:
            </p>
            <ul className="list-disc pl-5 space-y-2 text-xs text-stone-600">
              <li>
                <strong>Identity Information:</strong> Full legal name, profile portrait photograph, and 11-digit National Identification Number (NIN). NIN validation is processed directly against the National Identity Management Commission (NIMC) database.
              </li>
              <li>
                <strong>Contact Information:</strong> Active phone number (verified via SMS/carrier) and email address (verified via 6-digit one-time passcode).
              </li>
              <li>
                <strong>Physical Address:</strong> House number, street landmark, neighborhood/area, city, and state.
              </li>
              <li>
                <strong>Financial &amp; Settlement Data:</strong> Bank Verification Number (BVN) collected strictly upon first payout withdrawal for anti-money laundering (AML) compliance, bank account numbers, and transaction ledgers.
              </li>
              <li>
                <strong>Device &amp; Telemetry Data:</strong> IP addresses, browser fingerprint, device type, and session timestamps used for fraud prevention.
              </li>
            </ul>
          </div>

          {/* Section 2 - STRICT ADDRESS PRIVACY */}
          <div className="rounded-3xl border border-brand-200 bg-brand-50/50 p-6 sm:p-8 shadow-xs space-y-3">
            <h2 className="text-lg font-bold text-brand-900 flex items-center gap-2">
              <EyeSlash weight="bold" className="h-5 w-5 text-brand-700" />
              <span>Strict Public Address Privacy Safeguard</span>
            </h2>
            <p className="text-xs text-brand-950 leading-relaxed">
              In strict adherence to consumer safety and physical security across Nigeria:
            </p>
            <div className="rounded-2xl border border-brand-200 bg-white p-4 text-xs space-y-2 text-stone-800">
              <p className="font-semibold text-brand-900">
                🛡️ Your House Number and Landmark are NEVER Shown to the Public.
              </p>
              <p className="text-stone-600">
                Only your broad <strong>Neighborhood / Area, City, and State</strong> (e.g., &quot;Ikeja GRA, Ikeja, Lagos&quot;) are displayed on product listings, seller badges, and public search cards. Your specific residential address is encrypted and remains confidential, accessible only by verified dispute mediators in the event of an unresolved legal claim.
              </p>
            </div>
          </div>

          {/* Section 3 */}
          <div className="rounded-3xl border border-stone-200 bg-white p-6 sm:p-8 shadow-xs space-y-3">
            <h2 className="text-lg font-bold text-stone-900 flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-stone-100 text-stone-800 text-xs font-black">
                02
              </span>
              <span>How We Use Your Personal Data</span>
            </h2>
            <p>
              We process personal data only when a lawful basis exists under Section 25 of the NDPA 2023:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-xs text-stone-600">
              <li>
                <strong>Payment Protection:</strong> Generating dedicated transaction settlement accounts, tracking milestones, and securing payments until physical OTP exchange.
              </li>
              <li>
                <strong>Identity Authentication:</strong> Preventing anonymous bad actors, identity theft, and fake bank transfer scams.
              </li>
              <li>
                <strong>Dispute Resolution:</strong> Providing an immutable audit trail of offers, chat negotiations, and collection status.
              </li>
              <li>
                <strong>Regulatory Compliance:</strong> Adhering to Central Bank of Nigeria (CBN), Money Laundering (Prevention and Prohibition) Act 2022, and NDPC standards.
              </li>
            </ul>
          </div>

          {/* Section 4 */}
          <div className="rounded-3xl border border-stone-200 bg-white p-6 sm:p-8 shadow-xs space-y-3">
            <h2 className="text-lg font-bold text-stone-900 flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-stone-100 text-stone-800 text-xs font-black">
                03
              </span>
              <span>Cookies &amp; Local Storage</span>
            </h2>
            <p>
              Akube9ja uses essential and functional cookies to maintain secure sessions, safeguard escrow transactions, and preserve user preferences:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-xs text-stone-600">
              <li>
                <strong>Authentication &amp; Security Cookies:</strong> Required to keep you securely signed in and prevent Cross-Site Request Forgery (CSRF).
              </li>
              <li>
                <strong>Escrow Session Cookies:</strong> Maintain your active offer negotiation states and OTP countdown tokens.
              </li>
              <li>
                <strong>Preference Cookies:</strong> Store location filters (e.g., Lagos, Abuja) and cookie consent preferences.
              </li>
            </ul>
            <p className="text-xs text-stone-500">
              You can manage cookie settings at any time via our Cookie Consent banner or through your browser settings.
            </p>
          </div>

          {/* Section 5 */}
          <div className="rounded-3xl border border-stone-200 bg-white p-6 sm:p-8 shadow-xs space-y-3">
            <h2 className="text-lg font-bold text-stone-900 flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-stone-100 text-stone-800 text-xs font-black">
                04
              </span>
              <span>Data Protection &amp; Security Standards</span>
            </h2>
            <p>
              All personal and financial credentials are protected using industry-standard security measures:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-xs text-stone-600">
              <li>AES-256 military-grade encryption for stored identifiers and banking tokens.</li>
              <li>TLS 1.3 encryption on all data transfers between your browser and our servers.</li>
              <li>Zero plaintext storage of passwords or raw BVN credentials.</li>
              <li>Role-based access control (RLS) restricting customer data access to authorized, vetted personnel only.</li>
            </ul>
          </div>

          {/* Section 6 */}
          <div className="rounded-3xl border border-stone-200 bg-white p-6 sm:p-8 shadow-xs space-y-3">
            <h2 className="text-lg font-bold text-stone-900 flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-stone-100 text-stone-800 text-xs font-black">
                05
              </span>
              <span>Your Statutory Rights under NDPA</span>
            </h2>
            <p>
              As a Nigerian data subject, you are entitled under the NDPA to:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-xs text-stone-600">
              <li>Request access to the personal data we hold about you.</li>
              <li>Request rectification of inaccurate contact or address details.</li>
              <li>Request erasure of your account data (subject to mandatory transaction tax and anti-fraud retention periods).</li>
              <li>Lodge a complaint with the Nigeria Data Protection Commission (NDPC).</li>
            </ul>
            <div className="pt-2">
              <p className="text-xs text-stone-600">
                To exercise your rights or contact our Data Protection Officer (DPO), email:{" "}
                <a href="mailto:dpo@akube9ja.com" className="font-bold underline text-brand-700">
                  dpo@akube9ja.com
                </a>
              </p>
            </div>
          </div>
        </div>

        {/* Footer CTAs */}
        <div className="mt-8 rounded-3xl bg-stone-900 p-6 sm:p-8 text-white flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-xs text-stone-300">
            Read how our escrow rules protect your payments.
          </div>
          <Link
            href="/terms"
            className="rounded-xl bg-brand-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-brand-500 transition-colors shrink-0"
          >
            Review Terms of Service
          </Link>
        </div>
      </div>
    </div>
  );
}

