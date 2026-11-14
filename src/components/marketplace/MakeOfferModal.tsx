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
  ); // Suggest 10% below asking by default
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen) return null;

  const commission = Math.round(offerPrice * 0.1); // 10% platform fee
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/50 backdrop-blur-sm p-4 animate-fadeIn">
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-stone-200 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-200 px-6 py-4">
          <div className="flex items-center gap-2">
            <Tag className="h-5 w-5 text-brand-700" />
            <h3 className="text-base font-black text-stone-900">
              Submit Structured Offer
            </h3>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {submitted ? (
          <div className="p-8 text-center space-y-3">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-100 text-brand-700">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <h4 className="text-lg font-bold text-stone-900">
              Offer Sent to {listing.seller.name}!
            </h4>
            <p className="text-xs text-stone-500 max-w-sm mx-auto">
              The seller will review your offer of ₦{offerPrice.toLocaleString("en-NG")}. You will be notified when they accept, counter, or decline.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            {/* Item summary */}
            <div className="flex items-center gap-3 rounded-xl bg-stone-50 p-3 border border-stone-200">
              <div className="relative h-12 w-12 rounded-lg overflow-hidden bg-stone-200 shrink-0">
                <img
                  src={listing.images[0]}
                  alt={listing.title}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-xs font-bold text-stone-900 truncate">
                  {listing.title}
                </h4>
                <div className="text-[11px] text-stone-500">
                  Asking Price: <span className="font-bold text-stone-900">{formatNaira(listing.priceKobo)}</span>
                </div>
              </div>
            </div>

            {/* Offer Input */}
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-stone-500 block mb-1.5">
                Your Offer Amount (₦)
              </label>
              <div className="relative flex items-center">
                <span className="absolute left-3.5 text-base font-black text-stone-400">
                  ₦
                </span>
                <input
                  type="number"
                  min={1000}
                  step={500}
                  value={offerPrice}
                  onChange={(e) => setOfferPrice(Number(e.target.value))}
                  required
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 py-2.5 pl-9 pr-4 text-base font-black text-stone-900 focus:border-brand-700 focus:bg-white focus:outline-none focus:ring-1 focus:ring-brand-700"
                />
              </div>
              <p className="mt-1 text-[11px] text-stone-400">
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
                    className="flex-1 rounded-lg border border-stone-200 py-1.5 text-xs font-semibold text-stone-700 hover:border-brand-600 hover:bg-brand-50 hover:text-brand-800 transition-all"
                  >
                    ₦{val.toLocaleString("en-NG")} (-{(100 - factor * 100).toFixed(0)}%)
                  </button>
                );
              })}
            </div>

            {/* Transparent Commission Breakdown (PRD Section 7.1) */}
            <div className="rounded-xl border border-stone-200 bg-stone-50/80 p-3.5 space-y-1.5 text-xs">
              <div className="flex justify-between text-stone-600">
                <span>Proposed Sale Price:</span>
                <span className="font-bold text-stone-900">
                  ₦{offerPrice.toLocaleString("en-NG")}
                </span>
              </div>
              <div className="flex justify-between text-stone-500 text-[11px]">
                <span>Platform Commission (10% Seller Fee):</span>
                <span>-₦{commission.toLocaleString("en-NG")}</span>
              </div>
              <div className="flex justify-between pt-1.5 border-t border-stone-200 text-stone-700 font-medium">
                <span>Seller Net Settlement:</span>
                <span className="font-bold text-brand-700">
                  ₦{sellerNet.toLocaleString("en-NG")}
                </span>
              </div>
            </div>

            {/* Escrow Trust note */}
            <div className="flex items-start gap-2 text-[11px] text-stone-500">
              <ShieldCheck className="h-4 w-4 text-brand-700 shrink-0 mt-0.5" />
              <span>
                No prepayment is charged until the seller accepts. If accepted, payment is safely held until physical OTP collection.
              </span>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-xl border border-stone-300 py-2.5 text-xs font-bold text-stone-700 hover:bg-stone-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand-700 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-brand-800 transition-colors"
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

