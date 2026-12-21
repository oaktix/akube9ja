"use client";

import { useState } from "react";
import { WarningCircle, X, ArrowRight } from "@phosphor-icons/react";

interface CancellationReasonModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCancel: (reason: string, category: string) => void;
  offerTitle?: string;
}

const CANCELLATION_CATEGORIES = [
  { label: "Item not as described", value: "item_not_as_described" },
  { label: "Item damaged or defective", value: "item_damaged" },
  { label: "Seller unresponsive", value: "seller_unresponsive" },
  { label: "Changed my mind", value: "changed_mind" },
  { label: "Price dispute", value: "price_dispute" },
  { label: "Other", value: "other" },
];

export function CancellationReasonModal({
  isOpen,
  onClose,
  onCancel,
  offerTitle,
}: CancellationReasonModalProps) {
  const [reason, setReason] = useState("");
  const [category, setCategory] = useState(CANCELLATION_CATEGORIES[0].value);
  const [customReason, setCustomReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isCategoryOther = category === "other";
  const finalReason = isCategoryOther ? customReason : reason || category;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!finalReason.trim()) return;
    setIsSubmitting(true);
    onCancel(finalReason.trim(), category);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 sm:p-6 backdrop-blur-sm">
      <div className="relative w-full max-w-md rounded-[22px] bg-white border border-[#e0e0e0] shadow-xl overflow-hidden flex flex-col">
        <div className="bg-rose-50 border-b border-rose-100 px-6 py-5 flex items-start gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-rose-100 text-rose-600 shrink-0">
            <WarningCircle className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <h3 className="text-sm font-semibold text-rose-900 leading-tight">
              Cancel Order Inspection
            </h3>
            <p className="text-[11px] text-rose-600 mt-1">
              Buyer is not satisfied after inspection. Escrow funds will be refunded.<br />
              {offerTitle ? (
                <>
                  Item: <strong className="text-rose-900 font-medium">{offerTitle}</strong>
                </>
              ) : null}
            </p>
          </div>
          <button
            onClick={onClose}
            className="h-8 w-8 rounded-full flex items-center justify-center bg-transparent text-rose-400 hover:bg-rose-100 hover:text-rose-600 active:scale-[0.95] transition-all"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider">
                What is the main reason?
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {CANCELLATION_CATEGORIES.map((cat) => (
                  <button
                    key={cat.value}
                    type="button"
                    onClick={() => {
                      setCategory(cat.value);
                      if (cat.value !== "other") setReason(cat.value);
                      setCustomReason("");
                    }}
                    className={`flex items-center gap-2 px-3 py-2.5 rounded-[12px] text-xs font-medium border transition-all ${
                      category === cat.value
                        ? "bg-rose-50 border-rose-200 text-rose-700"
                        : "bg-white border-stone-200 text-stone-600 hover:bg-stone-50"
                    }`}
                  >
                    <span className={`h-3.5 w-3.5 rounded-full flex items-center justify-center ${
                      category === cat.value ? "bg-rose-600 text-white" : "bg-stone-200 text-stone-400"
                    }`}>
                      {category === cat.value ? <ArrowRight className="h-2 w-2" /> : ""}
                    </span>
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            {isCategoryOther && (
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider">
                  Please describe
                </label>
                <textarea
                  value={customReason}
                  onChange={(e) => setCustomReason(e.target.value)}
                  placeholder="e.g., Item had hidden defects not disclosed..."
                  rows={3}
                  className="w-full rounded-[12px] border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs text-stone-700 focus:border-brand-600 focus:outline-none transition-colors"
                />
              </div>
            )}

            {!isCategoryOther && reason && (
              <div className="p-3 rounded-[12px] bg-amber-50 border border-amber-100">
                <span className="text-[11px] font-medium text-amber-800">
                  Selected reason: {reason.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase())}
                </span>
              </div>
            )}

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-[12px] text-xs font-medium text-stone-600 bg-stone-100 hover:bg-stone-200 active:scale-[0.95] transition-all"
              >
                Keep Order Active
              </button>
              <button
                type="submit"
                disabled={isSubmitting || !finalReason.trim()}
                className="px-4 py-2 rounded-[12px] text-xs font-medium text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.95] transition-all"
              >
                {isSubmitting ? "Cancelling…" : "Confirm Cancellation"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
