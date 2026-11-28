"use client";

import Link from "next/link";
import {
  ShieldCheck,
  Lock,
  FileText,
  ArrowsClockwise,
  WarningCircle,
  CheckCircle,
  Buildings,
  ArrowLeft
} from "@phosphor-icons/react";

export default function TermsPage() {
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
                  <span>Official Legal Document | Revised November 2026</span>
                </div>
                  <h1 className="text-3xl sm:text-4xl font-brand font-semibold text-stone-900 tracking-tight">
                    Terms of Service
                  </h1>
                    <p className="text-sm text-stone-600 leading-relaxed max-w-3xl font-normal">
                      Welcome to Akube9ja. These Terms of Service (&quot;Terms&quot;) govern your access to and use of Akube9ja Marketplace Limited (&quot;Akube9ja&quot;, &quot;we&quot;, &quot;us&quot;, or &quot;our&quot;), including our website, APIs, protected payment infrastructure, and identity verification services across the Federal Republic of Nigeria.
                    </p>
                  </div>

                  {/* Content Sections */}
                  <div className="space-y-6 text-stone-800 text-sm leading-relaxed">
                    {/* Section 1 */}
                        <div className="rounded-[18px] border border-stone-200 bg-white p-6 sm:p-8 space-y-3">
                          <h2 className="text-lg font-semibold text-stone-900">
                            Acceptance & Eligibility
                          </h2>
                            <p className="text-stone-600">
                              By accessing, browsing, registering an account, listing an item, or purchasing any fairly used or pre-loved merchandise on Akube9ja, you expressly agree to be bound by these Terms and our Privacy Policy.
                            </p>
                            <p className="text-stone-600 text-xs">
                              To be eligible to transact, you must be a resident of Nigeria aged 18 or older, possess a valid 11-digit National Identification Number (NIN) registered with the National Identity Management Commission (NIMC), and hold a verified bank account with a licensed Nigerian financial institution.
                            </p>
                        </div>

                        {/* Section 2 */}
                            <div className="rounded-[18px] border border-stone-200 bg-white p-6 sm:p-8 space-y-3">
                              <h2 className="text-lg font-semibold text-stone-900">
                                Mandatory Identity Verification
                              </h2>
                                <p className="text-stone-600">
                                  Akube9ja operates a zero-anonymity policy. All users must authenticate their identity against the national database before they can publish listings, make offers, or withdraw funds.
                                </p>
                                <ul className="list-disc pl-5 space-y-1.5 text-xs text-stone-600">
                                  <li>
                                    <span className="font-medium text-stone-900">Immutable Legal Name:</span> Once authenticated against the NIMC database, your legal name is permanently tied to your profile and cannot be modified without court order or official gazette.
                                  </li>
                                  <li>
                                    <span className="font-medium text-stone-900">Photo Identity:</span> Sellers and buyers must maintain a clear, identifiable profile photograph.
                                  </li>
                                  <li>
                                    <span className="font-medium text-stone-900">Fraud Referral:</span> Any attempt to use cloned, synthetic, stolen, or proxy NINs will result in immediate termination and prompt reporting to the Economic and Financial Crimes Commission (EFCC) and Nigeria Police Force (NPF).
                                  </li>
                                </ul>
                            </div>

                            {/* Section 3 */}
                                <div className="rounded-[18px] border border-stone-200 bg-white p-6 sm:p-8 space-y-3">
                                  <h2 className="text-lg font-semibold text-stone-900">
                                    Protected Payment Custody
                                  </h2>
                                    <p className="text-stone-600">
                                      To eliminate fake bank alert scams and non-delivery fraud, all transactions on Akube9ja must route through protected settlement accounts.
                                    </p>
                                        <div className="rounded-[14px] border border-brand-200 bg-brand-50/60 p-4 text-xs space-y-2 text-brand-950">
                                          <div className="font-medium flex items-center gap-1.5 text-brand-900">
                                            <Lock weight="bold" className="h-4 w-4 text-brand-700" />
                                            <span>Buyer & Seller Protection Guarantee</span>
                                          </div>
                                            <p className="font-normal text-stone-700">
                                              When a buyer submits payment, funds are sequestered in an isolated, CBN-compliant virtual ledger. The seller is notified that funds are secured, but the seller cannot access or withdraw these funds until physical handover is confirmed. Under no circumstance should a buyer pay a seller directly via cash or external bank transfer.
                                            </p>
                                        </div>
                                      </div>

                                      {/* Section 4 */}
                                          <div className="rounded-[18px] border border-stone-200 bg-white p-6 sm:p-8 space-y-3">
                                            <h2 className="text-lg font-semibold text-stone-900">
                                              Physical Inspection & 6-Digit Collection OTP
                                            </h2>
                                              <p className="text-stone-600">
                                                Akube9ja transactions culminate in a physical meeting between the buyer and seller at an agreed safe public meetup point (e.g., shopping mall, verified hub, or security zone).
                                              </p>
                                              <ul className="list-disc pl-5 space-y-1.5 text-xs text-stone-600">
                                                <li>
                                                  <span className="font-medium text-stone-900">Inspection Right:</span> The buyer is entitled to thoroughly power on, test, and inspect the device or item (battery health, screen, IMEI, cloud locks, authenticity) prior to releasing payment.
                                                </li>
                                                <li>
                                                  <span className="font-medium text-stone-900">Confidential Handshake OTP:</span> Acceptance of the item is verified solely by the buyer providing their secret 6-digit OTP to the seller.
                                                </li>
                                                <li>
                                                  <span className="font-medium text-stone-900">Irrevocability:</span> Once the seller enters the valid 6-digit OTP into Akube9ja and settlement is confirmed, the transaction is marked as complete and escrow funds are disbursed to the seller&apos;s wallet. The OTP constitutes final, irrevocable acceptance of the item in its inspected state.
                                                </li>
                                              </ul>
                                          </div>

                                          {/* Section 5 */}
                                              <div className="rounded-[18px] border border-stone-200 bg-white p-6 sm:p-8 space-y-3">
                                                <h2 className="text-lg font-semibold text-stone-900">
                                                  Disputes & 3-Strike Seller Ban
                                                </h2>
                                                  <p className="text-stone-600">
                                                    If an item fails physical inspection (e.g., defective hardware, iCloud locked, counterfeit, or condition grossly misstated):
                                                  </p>
                                                  <ul className="list-disc pl-5 space-y-1.5 text-xs text-stone-600">
                                                    <li>
                                                      The buyer must withhold the 6-digit OTP and tap &quot;Raise Issue&quot; in the transaction chat.
                                                    </li>
                                                    <li>
                                                      Escrow funds remain locked pending review. Upon validation by our dispute team, the buyer receives a 100% refund of the purchase price.
                                                    </li>
                                                    <li>
                                                      <span className="font-medium text-stone-900">3-Strike Rule:</span> Any seller who accumulates three substantiated complaints of misrepresenting item condition, concealing defects, or listing counterfeit goods will have their account permanently suspended, with their NIN blacklisted nationwide.
                                                    </li>
                                                  </ul>
                                              </div>

                                              {/* Section 6 */}
                                                  <div className="rounded-[18px] border border-stone-200 bg-white p-6 sm:p-8 space-y-3">
                                                    <h2 className="text-lg font-semibold text-stone-900">
                                                      Platform Fee Structure & BVN Verification
                                                    </h2>
                                                      <p className="text-stone-600">
                                                        Akube9ja charges a flat 10% service commission on completed transactions, automatically deducted from the seller&apos;s payout upon successful OTP redemption. Browsing, listing, making offers, and purchasing are 100% free for buyers.
                                                      </p>
                                                      <p className="text-xs text-stone-600">
                                                        In accordance with Central Bank of Nigeria (CBN) AML/CFT guidelines, sellers must verify their Bank Verification Number (BVN) on their first wallet withdrawal to ensure payouts route to legitimate bank accounts matching their NIN identity.
                                                      </p>
                                                  </div>

                                                  {/* Section 7 */}
                                                      <div className="rounded-[18px] border border-stone-200 bg-white p-6 sm:p-8 space-y-3">
                                                        <h2 className="text-lg font-semibold text-stone-900">
                                                          Address Confidentiality & Governing Law
                                                        </h2>
                                                          <p className="text-stone-600">
                                                            To protect the physical safety of our users, private residential addresses (house numbers, building identifiers, and landmark directions) are strictly confidential and never published on listings or public profiles. Only Area, City, and State are visible to other users.
                                                          </p>
                                                          <p className="text-xs text-stone-600">
                                                            These Terms are governed by and construed in accordance with the laws of the Federal Republic of Nigeria. Any dispute not resolved through Akube9ja&apos;s internal mediation shall be settled under the Arbitration and Mediation Act 2023 in Lagos State, Nigeria.
                                                          </p>
                                                      </div>
                                                  </div>

                                                  {/* Footer CTAs */}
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

<div className="mt-8 rounded-[18px] bg-stone-900 p-6 sm:p-8 text-white flex flex-col sm:flex-row items-center justify-between gap-4">
                                                      <div className="text-xs text-stone-300">
                                                        Have questions about our escrow or terms? Contact legal compliance at{" "}
                                                          <a href="mailto:legal@akube9ja.com" className="font-medium underline text-brand-400">
                                                            legal@akube9ja.com
                                                          </a>
                                                      </div>
                                                      <Link
                                                        href="/privacy"
                                                        className="rounded-full bg-brand-600 px-5 py-2.5 text-xs font-medium text-white hover:bg-brand-500 transition-all active:scale-[0.95] shrink-0"
                                                      >
                                                        Read Privacy Policy
                                                      </Link>
                                                    </div>
                                                  </div>
                                              </div>
                                              );
}
