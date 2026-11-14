"use client";

import { useState } from "react";
import { X, ShieldCheck, Tag, ArrowRight } from "@phosphor-icons/react";
import { Listing } from "@/lib/types";
import { formatNaira } from "@/lib/utils";

interface MakeOfferModalProps {
  listing: Listing;
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (offerNaira: number) => void;
}

export function MakeOfferModal({
  listing,
  isOpen,
  onClose,
  onSubmit,
}: MakeOfferModalProps) {
  const askingPriceNaira = listing.priceKobo / 100;
  const [offerPrice, setOfferPrice] = useState(
    Math.round(askingPriceNaira * 0.9)
  );
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen) return null;

  const commission = Math.round(offerPrice * 0.1);
  const sellerNet = offerPrice - commission;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setTimeout(() => {
      onSubmit(offerPrice);
      setSubmitted(false);
      onClose();
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 animate-in fade-in">
      <div className="w-full max-w-lg rounded-[22px] bg-white border border-[#e0e0e0] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#e0e0e0] px-6 py-4 bg-[#fafafc]">
          <div className="flex items-center gap-2">
            <Tag className="h-4 w-4 text-brand-600" />
            <h3 className="text-base font-semibold text-[#1d1d1f] tracking-tight">
              Submit Structured Offer
            </h3>
          </div>
          <button
            onClick={onClose}
            className="h-7 w-7 rounded-full flex items-center justify-center bg-[#f5f5f7] text-stone-500 hover:text-[#1d1d1f] active:scale-[0.95] transition-all"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {submitted ? (
          <div className="p-8 text-center space-y-3">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700">
              <ShieldCheck className="h-7 w-7" />
            </div>
            <div className="space-y-1">
              <h4 className="text-lg font-semibold text-[#1d1d1f] tracking-tight">
                Offer Sent to {listing.seller.name}
              </h4>
              <p className="text-xs text-stone-500 max-w-sm mx-auto leading-relaxed">
                The seller will review your offer of ₦{offerPrice.toLocaleString("en-NG")}. You will be notified when they accept, counter, or decline.
              </p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            {/* Item summary */}
            <div className="flex items-center gap-3 rounded-[14px] bg-[#f5f5f7] p-3.5 border border-[#e0e0e0]">
              <div className="relative h-12 w-12 rounded-[10px] overflow-hidden bg-stone-200 shrink-0">
                <img
                  src={listing.images[0]}
                  alt={listing.title}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-xs font-semibold text-[#1d1d1f] truncate">
                  {listing.title}
                </h4>
                <div className="text-[11px] text-stone-500 mt-0.5">
                  Asking: <span className="font-semibold text-[#1d1d1f]">{formatNaira(listing.priceKobo)}</span>
                </div>
              </div>
            </div>

            {/* Offer Input */}
            <div>
              <label className="text-xs font-medium uppercase tracking-wider text-stone-500 block mb-2">
                Your Offer Amount (₦)
              </label>
              <div className="relative flex items-center">
                <span className="absolute left-4 text-base font-semibold text-stone-400">
                  ₦
                </span>
                <input
                  type="number"
                  min={1000}
                  step={500}
                  value={offerPrice}
                  onChange={(e) => setOfferPrice(Number(e.target.value))}
                  required
                  className="w-full rounded-full border border-[#e0e0e0] bg-[#fafafc] py-3 pl-9 pr-5 text-base font-semibold text-[#1d1d1f] focus:border-[#1d1d1f] focus:bg-white focus:outline-none transition-colors"
                />
              </div>
              <p className="mt-1.5 text-[11px] text-stone-400">
                Realistic offers close faster. Lowball offers below seller reserve are auto-declined.
              </p>
            </div>

            {/* Quick Offer Chips */}
            <div className="flex gap-2">
              {[0.95, 0.9, 0.85].map((factor) => {
                const val = Math.round(askingPriceNaira * factor);
                return (
                  <button
                    key={factor}
                    type="button"
                    onClick={() => setOfferPrice(val)}
                    className="flex-1 rounded-full border border-[#d2d2d7] py-2 text-xs font-medium text-stone-700 hover:border-[#1d1d1f] hover:text-[#1d1d1f] active:scale-[0.95] transition-all"
                  >
                    ₦{val.toLocaleString("en-NG")} ({-(100 - factor * 100).toFixed(0)}%)
                  </button>
                );
              })}
            </div>

            {/* Transparent Commission Breakdown */}
            <div className="rounded-[14px] border border-[#e0e0e0] bg-[#fafafc] p-4 space-y-1.5 text-xs">
              <div className="flex justify-between text-stone-600">
                <span>Proposed Sale Price:</span>
                <span className="font-semibold text-[#1d1d1f]">
                  ₦{offerPrice.toLocaleString("en-NG")}
                </span>
              </div>
              <div className="flex justify-between text-stone-500 text-[11px]">
                <span>Platform Commission (10% Seller Fee):</span>
                <span>-₦{commission.toLocaleString("en-NG")}</span>
              </div>
              <div className="flex justify-between pt-1.5 border-t border-[#e0e0e0]/70 text-stone-700 font-medium">
                <span>Seller Net Settlement:</span>
                <span className="font-semibold text-brand-600">
                  ₦{sellerNet.toLocaleString("en-NG")}
                </span>
              </div>
            </div>

            {/* Escrow Trust note */}
            <div className="flex items-start gap-2 text-[11px] text-stone-500">
              <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                No prepayment is charged until the seller accepts. If accepted, payment is safely held until physical OTP collection.
              </span>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-full border border-[#d2d2d7] py-3 text-xs font-medium text-stone-700 hover:border-stone-400 active:scale-[0.95] transition-all"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-brand-600 py-3 text-xs font-medium text-white hover:bg-brand-700 active:scale-[0.95] transition-all"
              >
                <span>Send Offer</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
