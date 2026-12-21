"use client";

import { useState } from "react";
import { Star, CheckCircle, X, ArrowRight } from "@phosphor-icons/react";

interface ReviewPromptModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (rating: number, comment: string) => void;
  revieweeName?: string;
  transactionTitle?: string;
}

export function ReviewPromptModal({
  isOpen,
  onClose,
  onSubmit,
  revieweeName,
  transactionTitle,
}: ReviewPromptModalProps) {
  const [rating, setRating] = useState<number | null>(null);
  const [comment, setComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const stars = [5, 4, 3, 2, 1];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rating) return;
    setIsSubmitting(true);
    onSubmit(rating, comment.trim());
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 sm:p-6 backdrop-blur-sm">
      <div className="relative w-full max-w-md rounded-[22px] bg-white border border-[#e0e0e0] shadow-xl overflow-hidden flex flex-col">
        <div className="bg-brand-50 border-b border-brand-100 px-6 py-5 flex items-start gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-100 text-brand-600 shrink-0">
            <Star className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <h3 className="text-sm font-semibold text-brand-900 leading-tight">
              How was your transaction?
            </h3>
            <p className="text-[11px] text-brand-700 mt-1">
              {revieweeName ? (
                <>
                  Review your experience with{" "}
                  <strong className="text-brand-900 font-medium">{revieweeName}</strong>
                </>
              ) : null}
              {transactionTitle ? (
                <>
                  {" "}
                  on <strong className="text-brand-900 font-medium">{transactionTitle}</strong>
                </>
              ) : null}
              <br />
              Your feedback helps build trust on Akube9ja.
            </p>
          </div>
          <button
            onClick={onClose}
            className="h-8 w-8 rounded-full flex items-center justify-center bg-transparent text-brand-400 hover:bg-brand-100 hover:text-brand-600 active:scale-[0.95] transition-all"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider">
                Your Rating
              </label>
              <div className="flex items-center gap-1">
                {stars.map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                      rating !== null && rating >= star
                        ? "text-amber-400 bg-amber-50 border border-amber-200"
                        : "text-stone-300 hover:text-amber-400 hover:bg-amber-50 border-transparent"
                    }`}
                  >
                    <Star className={`h-5 w-5 ${rating !== null && rating >= star ? "fill-amber-400" : ""}`} />
                  </button>
                ))}
              </div>
              {rating !== null && (
                <p className={`text-[11px] font-medium ${
                  rating <= 2 ? "text-rose-600" : rating <= 3 ? "text-amber-600" : "text-emerald-600"
                }`}>
                  {rating === 5 ? "Excellent" : rating === 4 ? "Good" : rating === 3 ? "Average" : rating === 2 ? "Fair" : "Poor"}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider">
                Comment (optional)
              </label>
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share what you liked or how we can improve..."
                rows={3}
                className="w-full rounded-[12px] border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs text-stone-700 focus:border-brand-600 focus:outline-none transition-colors"
              />
            </div>

            <div className="pt-1 flex justify-end">
              <button
                type="submit"
                disabled={!rating || isSubmitting}
                className="px-4 py-2.5 rounded-[12px] text-xs font-medium text-white bg-brand-600 hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.95] transition-all"
              >
                {isSubmitting ? "Submitting…" : <><ArrowRight className="h-4 w-4 mr-1.5" /> Submit Review</>}
              </button>
            </div>
          </form>
        </div>

        <div className="bg-[#f5f5f7] px-6 py-3 border-t border-stone-100 text-center">
          <button
            onClick={onClose}
            className="text-[11px] font-medium text-stone-500 hover:text-stone-700 active:scale-[0.95] transition-all"
          >
            Skip for now
          </button>
        </div>
      </div>
    </div>
  );
}
