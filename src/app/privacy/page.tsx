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
      <div className="min-h-screen bg-[#f5f5f7] py-12 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl">
          {/* Back navigation */}
          <div className="mb-6">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-brand-700 transition-all active:scale-[0.95]"
            >
              <ArrowLeft weight="bold" className="h-4 w-4" />
              <span>Back to Home</span>
            </Link>
          </div>

          {/* Header */}
              <div className="rounded-[18px] border border-stone-200 bg-white p-8 sm:p-12 space-y-4 mb-8">
                <div className="inline-flex items-center gap-2 rounded-full bg-brand-50 border border-brand-200 px-3.5 py-1 text-xs font-medium text-brand-800">
                  <ShieldCheck weight="fill" className="h-4 w-4 text-brand-700" />
                  <span>NDPA 2023 Compliant | Effective November 2026</span>
                </div>
                  <h1 className="text-3xl sm:text-4xl font-brand font-semibold text-stone-900 tracking-tight">
                    Privacy Policy
                  </h1>
                    <p className="text-sm text-stone-600 leading-relaxed max-w-3xl font-normal">
                      At Akube9ja Marketplace Limited (&quot;Akube9ja&quot;, &quot;we&quot;, &quot;our&quot;, or &quot;us&quot;), we take your personal data and financial privacy seriously. This Privacy Policy details how we collect, process, safeguard, and disclose your personal data in accordance with the Nigeria Data Protection Act (NDPA) 2023 and guidelines issued by the Nigeria Data Protection Commission (NDPC).
                    </p>
                  </div>

                  {/* Policy Sections */}
                  <div className="space-y-6 text-stone-800 text-sm leading-relaxed">
                    {/* Section 1 */}
                        <div className="rounded-[18px] border border-stone-200 bg-white p-6 sm:p-8 space-y-3">
                          <h2 className="text-lg font-semibold text-stone-900">
                            Information We Collect
                          </h2>
                            <p className="text-stone-600">
                              To provide a safe, fraud-free marketplace for pre-loved and fairly used items, we collect specific categories of personal data:
                            </p>
                            <ul className="list-disc pl-5 space-y-2 text-xs text-stone-600">
                              <li>
                                <span className="font-medium text-stone-900">Identity Information:</span> Full legal name, profile portrait photograph, and 11-digit National Identification Number (NIN). NIN validation is processed directly against the National Identity Management Commission (NIMC) database.
                              </li>
                              <li>
                                <span className="font-medium text-stone-900">Contact Information:</span> Active phone number (verified via SMS/carrier) and email address (verified via 6-digit one-time passcode).
                              </li>
                              <li>
                                <span className="font-medium text-stone-900">Physical Address:</span> House number, street landmark, neighborhood/area, city, and state.
                              </li>
                              <li>
                                <span className="font-medium text-stone-900">Financial & Settlement Data:</span> Bank Verification Number (BVN) collected strictly upon first payout withdrawal for anti-money laundering (AML) compliance, bank account numbers, and transaction ledgers.
                              </li>
                              <li>
                                <span className="font-medium text-stone-900">Device & Telemetry Data:</span> IP addresses, browser fingerprint, device type, and session timestamps used for fraud prevention.
                              </li>
                            </ul>
                        </div>

                        {/* Section 2 - STRICT ADDRESS PRIVACY */}
                            <div className="rounded-[18px] border border-brand-200 bg-brand-50/50 p-6 sm:p-8 space-y-3">
                              <h2 className="text-lg font-semibold text-brand-900 flex items-center gap-2">
                                <EyeSlash weight="bold" className="h-5 w-5 text-brand-700" />
                                <span>Strict Public Address Privacy Safeguard</span>
                              </h2>
                                <p className="text-xs text-brand-950 leading-relaxed font-normal">
                                  In strict adherence to consumer safety and physical security across Nigeria:
                                </p>
                                    <div className="rounded-[14px] border border-brand-200 bg-white p-4 text-xs space-y-2 text-stone-800">
                                      <p className="font-medium text-brand-900">
                                        Your House Number and Landmark are Never Shown to the Public.
                                      </p>
                                        <p className="text-stone-600 font-normal">
                                          Only your broad Neighborhood, Area, City, and State (e.g., &quot;Ikeja GRA, Ikeja, Lagos&quot;) are displayed on product listings, seller badges, and public search cards. Your specific residential address is encrypted and remains confidential, accessible only by verified dispute mediators in the event of an unresolved legal claim.
                                        </p>
                                    </div>
                                </div>

                                {/* Section 3 */}
                                    <div className="rounded-[18px] border border-stone-200 bg-white p-6 sm:p-8 space-y-3">
                                      <h2 className="text-lg font-semibold text-stone-900">
                                        How We Use Your Personal Data
                                      </h2>
                                        <p className="text-stone-600">
                                          We process personal data only when a lawful basis exists under Section 25 of the NDPA 2023:
                                        </p>
                                        <ul className="list-disc pl-5 space-y-1.5 text-xs text-stone-600">
                                          <li>
                                            <span className="font-medium text-stone-900">Payment Protection:</span> Generating dedicated transaction settlement accounts, tracking milestones, and securing payments until physical OTP exchange.
                                          </li>
                                          <li>
                                            <span className="font-medium text-stone-900">Identity Authentication:</span> Preventing anonymous bad actors, identity theft, and fake bank transfer scams.
                                          </li>
                                          <li>
                                            <span className="font-medium text-stone-900">Dispute Resolution:</span> Providing an immutable audit trail of offers, chat negotiations, and collection status.
                                          </li>
                                          <li>
                                            <span className="font-medium text-stone-900">Regulatory Compliance:</span> Adhering to Central Bank of Nigeria (CBN), Money Laundering (Prevention and Prohibition) Act 2022, and NDPC standards.
                                          </li>
                                        </ul>
                                    </div>

                                    {/* Section 4 */}
                                        <div className="rounded-[18px] border border-stone-200 bg-white p-6 sm:p-8 space-y-3">
                                          <h2 className="text-lg font-semibold text-stone-900">
                                            Cookies & Local Storage
                                          </h2>
                                            <p className="text-stone-600">
                                              Akube9ja uses essential and functional cookies to maintain secure sessions, safeguard escrow transactions, and preserve user preferences:
                                            </p>
                                            <ul className="list-disc pl-5 space-y-1.5 text-xs text-stone-600">
                                              <li>
                                                <span className="font-medium text-stone-900">Authentication & Security Cookies:</span> Required to keep you securely signed in and prevent Cross-Site Request Forgery (CSRF).
                                              </li>
                                              <li>
                                                <span className="font-medium text-stone-900">Escrow Session Cookies:</span> Maintain your active offer negotiation states and OTP countdown tokens.
                                              </li>
                                              <li>
                                                <span className="font-medium text-stone-900">Preference Cookies:</span> Store location filters (e.g., Lagos, Abuja) and cookie consent preferences.
                                              </li>
                                            </ul>
                                            <p className="text-xs text-stone-500">
                                              You can manage cookie settings at any time via our Cookie Consent banner or through your browser settings.
                                            </p>
                                        </div>

                                        {/* Section 5 */}
                                            <div className="rounded-[18px] border border-stone-200 bg-white p-6 sm:p-8 space-y-3">
                                              <h2 className="text-lg font-semibold text-stone-900">
                                                Data Protection & Security Standards
                                              </h2>
                                                <p className="text-stone-600">
                                                  All personal and financial credentials are protected using industry-standard security measures:
                                                </p>
                                                <ul className="list-disc pl-5 space-y-1.5 text-xs text-stone-600">
                                                  <li>AES-256 encryption for stored identifiers and banking tokens.</li>
                                                  <li>TLS 1.3 encryption on all data transfers between your browser and our servers.</li>
                                                  <li>Zero plaintext storage of passwords or raw BVN credentials.</li>
                                                  <li>Role-based access control restricting customer data access to authorized, vetted personnel only.</li>
                                                </ul>
                                            </div>

                                            {/* Section 6 */}
                                                <div className="rounded-[18px] border border-stone-200 bg-white p-6 sm:p-8 space-y-3">
                                                  <h2 className="text-lg font-semibold text-stone-900">
                                                    Your Statutory Rights under NDPA
                                                  </h2>
                                                    <p className="text-stone-600">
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
                                          To exercise your rights or contact our Data Protection Officer, email:{" "}
                                          <a href="mailto:dpo@akube9ja.com" className="font-medium underline text-brand-700">
                                            dpo@akube9ja.com
                                          </a>
                                      </p>
                                    </div>
                                  </div>
                                </div>

                                {/* Section 7 - Third Party Disclosure */}
                                <div className="rounded-[18px] border border-stone-200 bg-white p-6 sm:p-8 space-y-3">
                                  <h2 className="text-lg font-semibold text-stone-900">
                                    Sharing with Third Parties
                                  </h2>
                                  <p className="text-stone-600">
                                    We may share certain personal data with trusted third-party service providers
                                    solely for the purposes of account creation, identity verification, payment
                                    processing, and fraud prevention. These third parties are contractually
                                    obligated to protect your data and may not use it for their own purposes.
                                    We do not sell your personal data to any third party.
                                  </p>
                                </div>

                                {/* Footer CTAs */}
                                              <div className="mt-8 rounded-[18px] bg-stone-900 p-6 sm:p-8 text-white flex flex-col sm:flex-row items-center justify-between gap-4">
                                                <div className="text-xs text-stone-300">
                                                  Read how our escrow rules protect your payments.
                                                </div>
                                                <Link
                                                  href="/terms"
                                                  className="rounded-full bg-brand-600 px-5 py-2.5 text-xs font-medium text-white hover:bg-brand-500 transition-all active:scale-[0.95] shrink-0"
                                                >
                                                  Review Terms of Service
                                                </Link>
                                              </div>
                                            </div>
                                        </div>
                                        );
}
