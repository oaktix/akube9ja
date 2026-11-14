"use client";

import { useState } from "react";
import Link from "next/link";
import {
  CheckCircle,
  ShieldCheck,
  Tag,
  ShoppingBag,
  ArrowRight,
  Sparkle
} from "@phosphor-icons/react";
import { formatNaira } from "@/lib/utils";

export default function PricingPage() {
  const [samplePrice, setSamplePrice] = useState(150000); // ₦150,000

  const commission = Math.round(samplePrice * 0.10);
  const sellerNet = samplePrice - commission;

  return (
      <div className="min-h-screen bg-[#f5f5f7] py-16 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl space-y-16">
          {/* Header */}
          <div className="text-center max-w-3xl mx-auto space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full bg-brand-50 border border-brand-200 px-3.5 py-1 text-xs font-medium text-brand-800">
                <Sparkle weight="bold" className="h-4 w-4 text-brand-600" />
                <span>Zero Hidden Fees: Simple and Transparent</span>
              </div>
                <h1 className="text-4xl sm:text-5xl font-brand font-semibold text-stone-900 tracking-tight">
                  Fair Pricing for Every Nigerian
                </h1>
                  <p className="text-base text-stone-600 leading-relaxed font-normal">
                    Free for buyers. Only 10% flat commission for sellers when your item is successfully inspected, accepted, and paid for. No upfront charges.
                  </p>
                </div>

                {/* Pricing Cards Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {/* Buyer Card */}
                    <div className="rounded-[18px] border border-stone-200 bg-white p-8 sm:p-10 flex flex-col justify-between space-y-8">
                      <div className="space-y-6">
                        <div className="flex items-center justify-between">
                            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-700">
                              <ShoppingBag weight="bold" className="h-6 w-6" />
                            </div>
                              <span className="rounded-full bg-emerald-100 text-emerald-800 px-3 py-1 text-xs font-medium">
                                100% Free
                              </span>
                          </div>

                          <div>
                            <h3 className="text-2xl font-semibold text-stone-900 tracking-tight">For Buyers</h3>
                            <p className="text-xs text-stone-500 mt-1">
                              Discover and buy verified pre-loved items with complete peace of mind.
                            </p>
                          </div>

                            <div className="text-4xl font-semibold text-stone-900 tracking-tight">
                              ₦0 <span className="text-sm font-normal text-stone-400">/ forever</span>
                            </div>

                            <ul className="space-y-3.5 text-xs text-stone-700">
                              <li className="flex items-center gap-2.5">
                                <CheckCircle weight="fill" className="h-4 w-4 text-brand-600 shrink-0" />
                                <span>Free browsing, searching, and filtering nationwide</span>
                              </li>
                              <li className="flex items-center gap-2.5">
                                <CheckCircle weight="fill" className="h-4 w-4 text-brand-600 shrink-0" />
                                <span>Free negotiation and counter-offers</span>
                              </li>
                              <li className="flex items-center gap-2.5">
                                <CheckCircle weight="fill" className="h-4 w-4 text-brand-600 shrink-0" />
                                <span>100% payment protection until you physically test the item</span>
                              </li>
                              <li className="flex items-center gap-2.5">
                                <CheckCircle weight="fill" className="h-4 w-4 text-brand-600 shrink-0" />
                                <span>Full refund if item fails inspection or condition does not match</span>
                              </li>
                              <li className="flex items-center gap-2.5">
                                <CheckCircle weight="fill" className="h-4 w-4 text-brand-600 shrink-0" />
                                <span>Direct 6-digit OTP control over payment release</span>
                              </li>
                            </ul>
                          </div>

                          <Link
                            href="/marketplace"
                            className="w-full flex items-center justify-center gap-2 rounded-full bg-stone-900 py-3.5 text-xs font-medium text-white hover:bg-brand-600 transition-all active:scale-[0.95]"
                          >
                            <span>Start Shopping</span>
                            <ArrowRight weight="bold" className="h-4 w-4" />
                          </Link>
                        </div>

                        {/* Seller Card */}
                            <div className="rounded-[18px] border-2 border-brand-500 bg-white p-8 sm:p-10 flex flex-col justify-between space-y-8 relative overflow-hidden">
                              <div className="absolute top-0 right-0 bg-brand-600 text-white text-[10px] font-medium uppercase tracking-widest px-4 py-1.5 rounded-bl-[14px]">
                                Pay Only When Sold
                              </div>

                              <div className="space-y-6">
                                <div className="flex items-center justify-between">
                                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-100 text-brand-700">
                                      <Tag weight="bold" className="h-6 w-6" />
                                    </div>
                                  </div>

                                  <div>
                                    <h3 className="text-2xl font-semibold text-stone-900 tracking-tight">For Sellers</h3>
                                    <p className="text-xs text-stone-500 mt-1">
                                      Turn pre-loved gadgets and goods into cash with zero fake alert anxiety.
                                    </p>
                                  </div>

                                    <div className="text-4xl font-semibold text-brand-600 tracking-tight">
                                      10% <span className="text-sm font-normal text-stone-400">/ successful sale</span>
                                    </div>

                                    <ul className="space-y-3.5 text-xs text-stone-700">
                                      <li className="flex items-center gap-2.5">
                                        <CheckCircle weight="fill" className="h-4 w-4 text-brand-600 shrink-0" />
                                        <span>₦0 upfront listing fees: list unlimited items</span>
                                      </li>
                                      <li className="flex items-center gap-2.5">
                                        <CheckCircle weight="fill" className="h-4 w-4 text-brand-600 shrink-0" />
                                        <span>Zero charge if your item does not sell</span>
                                      </li>
                                      <li className="flex items-center gap-2.5">
                                        <CheckCircle weight="fill" className="h-4 w-4 text-brand-600 shrink-0" />
                                        <span>Buyer payment is confirmed before you meet</span>
                                      </li>
                                      <li className="flex items-center gap-2.5">
                                        <CheckCircle weight="fill" className="h-4 w-4 text-brand-600 shrink-0" />
                                        <span>Instant wallet payout the second buyer OTP is entered</span>
                                      </li>
                                      <li className="flex items-center gap-2.5">
                                        <CheckCircle weight="fill" className="h-4 w-4 text-brand-600 shrink-0" />
                                        <span>Fast bank withdrawal to any commercial Nigerian bank</span>
                                      </li>
                                    </ul>
                                  </div>

                                  <Link
                                    href="/dashboard/sell"
                                    className="w-full flex items-center justify-center gap-2 rounded-full bg-brand-600 py-3.5 text-xs font-medium text-white hover:bg-brand-700 transition-all active:scale-[0.95]"
                                  >
                                    <span>List Your Item</span>
                                    <ArrowRight weight="bold" className="h-4 w-4" />
                                  </Link>
                                </div>
                              </div>

                              {/* Interactive Payout Calculator */}
                                <div className="rounded-[18px] border border-stone-200 bg-white p-8 sm:p-12 space-y-8">
                                  <div className="text-center max-w-xl mx-auto space-y-2">
                                      <h3 className="text-xl sm:text-2xl font-semibold text-stone-900 tracking-tight">
                                        Calculate Your Seller Payout
                                      </h3>
                                      <p className="text-xs text-stone-500">
                                        See exactly what you take home after the 10% commission.
                                      </p>
                                  </div>

                                  <div className="max-w-md mx-auto space-y-4">
                                    <div>
                                        <label className="text-xs font-medium uppercase tracking-wider text-stone-500 block mb-2 text-center">
                                          Selling Price (₦)
                                        </label>
                                        <input
                                          type="number"
                                          min={5000}
                                          max={5000000}
                                          step={5000}
                                          value={samplePrice}
                                          onChange={(e) => setSamplePrice(Number(e.target.value) || 0)}
                                          className="w-full text-center text-3xl font-mono font-semibold text-stone-900 rounded-[14px] border border-stone-300 py-3 focus:border-brand-600 focus:outline-none"
                                        />
                                    </div>

                                    <input
                                      type="range"
                                      min={10000}
                                      max={1500000}
                                      step={10000}
                                      value={samplePrice}
                                      onChange={(e) => setSamplePrice(Number(e.target.value))}
                                      className="w-full accent-brand-600 cursor-pointer"
                                    />

                                    <div className="grid grid-cols-2 gap-4 pt-4 border-t border-stone-100">
                                          <div className="rounded-[14px] border border-stone-200 bg-stone-50 p-4 text-center">
                                            <span className="text-[11px] font-medium text-stone-500 uppercase tracking-wider block">
                                              10% Platform Fee
                                            </span>
                                              <span className="text-lg font-semibold text-stone-700 mt-1 block">
                                                {formatNaira(commission * 100)}
                                              </span>
                                          </div>
                                              <div className="rounded-[14px] border border-brand-200 bg-brand-50 p-4 text-center">
                                                <span className="text-[11px] font-medium text-brand-800 uppercase tracking-wider block">
                                                  You Take Home
                                                </span>
                                                  <span className="text-xl font-semibold text-brand-700 mt-1 block">
                                                    {formatNaira(sellerNet * 100)}
                                                  </span>
                                              </div>
                                          </div>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                                );
}
