"use client";

import { useState } from "react";
import { X, Trash, CircleNotch } from "@phosphor-icons/react";
import { Listing } from "@/lib/types";

const DELETE_REASONS = [
  "Item already sold elsewhere",
  "Changed my mind",
  "Price renegotiation",
  "Item damaged / condition changed",
  "Duplicate listing",
  "Other",
];

interface DeleteListingModalProps {
  listing: Listing;
  isDeleting: boolean;
  onConfirm: (listing: Listing, reason?: string) => void;
  onClose: () => void;
}

export function DeleteListingModal({
  listing,
  isDeleting,
  onConfirm,
  onClose,
}: DeleteListingModalProps) {
  const [selectedReason, setSelectedReason] = useState<string | null>(null);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-sm rounded-[18px] bg-white border border-stone-200 overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-5 pb-4 border-b border-stone-100">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-rose-50 border border-rose-200">
              <Trash weight="bold" className="h-3.5 w-3.5 text-rose-600" />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-[#1d1d1f]">Delete Listing</h3>
              <p className="text-[11px] text-stone-400 leading-tight">This action cannot be undone</p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isDeleting}
            className="rounded-full p-1.5 text-stone-400 hover:bg-stone-100 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="px-5 py-4 space-y-4">
          {/* Listing title preview */}
          <div className="rounded-[12px] bg-[#f5f5f7] border border-stone-200 px-3.5 py-2.5">
            <p className="text-[10px] font-medium text-stone-400 uppercase tracking-wide mb-0.5">Listing</p>
            <p className="text-xs font-semibold text-[#1d1d1f] line-clamp-2">{listing.title}</p>
          </div>

          {/* Reason chips */}
          <div>
            <p className="text-xs font-medium text-stone-700 mb-2">Why are you removing this listing?</p>
            <div className="flex flex-wrap gap-1.5">
              {DELETE_REASONS.map((reason) => (
                <button
                  key={reason}
                  type="button"
                  onClick={() =>
                    setSelectedReason((prev) => (prev === reason ? null : reason))
                  }
                  className={`rounded-full px-3 py-1 text-xs font-medium border transition-all active:scale-[0.96] ${
                    selectedReason === reason
                      ? "bg-[#1d1d1f] text-white border-[#1d1d1f]"
                      : "bg-white text-stone-700 border-stone-200 hover:border-stone-400"
                  }`}
                >
                  {reason}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 pb-5 space-y-2">
          {/* Primary CTA */}
          <button
            onClick={() => onConfirm(listing, selectedReason ?? undefined)}
            disabled={isDeleting || !selectedReason}
            className="w-full flex items-center justify-center gap-2 rounded-[12px] bg-[#1d1d1f] px-4 py-2.5 text-xs font-semibold text-white hover:bg-black disabled:opacity-40 active:scale-[0.98] transition-all"
          >
            {isDeleting ? (
              <CircleNotch weight="bold" className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Trash weight="bold" className="h-3.5 w-3.5" />
            )}
            <span>{isDeleting ? "Deleting..." : "Delete Listing"}</span>
          </button>

          {/* Skip link */}
          <button
            onClick={() => onConfirm(listing, undefined)}
            disabled={isDeleting}
            className="w-full text-center text-[11px] text-stone-400 hover:text-rose-600 transition-colors disabled:opacity-40"
          >
            Skip &amp; Delete Anyway
          </button>
        </div>
      </div>
    </div>
  );
}
