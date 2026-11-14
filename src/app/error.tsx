"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Warning, ArrowsClockwise, House } from "@phosphor-icons/react";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log error to monitoring
    console.error("Akube9ja Application Error:", error);
  }, [error]);

  return (
    <div className="min-h-[75vh] flex items-center justify-center p-6 bg-stone-50">
      <div className="max-w-md w-full rounded-[18px] border border-stone-200 bg-white p-8 text-center space-y-5 shadow-lg">
        {/* Soft Red Ring Warning Icon */}
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 ring-8 ring-rose-50/50">
          <Warning weight="bold" className="h-8 w-8" />
        </div>

        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-rose-600 bg-rose-50 px-2.5 py-0.5 rounded-md border border-rose-200">
            Escrow Guard Protection
          </span>
          <h2 className="text-xl font-black text-stone-900 mt-2">
            Something Went Wrong
          </h2>
          <p className="text-xs text-stone-500 mt-1 leading-relaxed">
            We encountered a temporary processing glitch. Your escrow funds and listings remain 100% secure.
          </p>
        </div>

        {error.digest && (
          <div className="rounded-xl bg-stone-100 p-2 text-[10px] font-mono text-stone-600 truncate">
            Ref: {error.digest}
          </div>
        )}

        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            onClick={() => reset()}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-brand-700 px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-brand-800 transition-colors"
          >
            <ArrowsClockwise weight="bold" className="h-4 w-4" />
            <span>Try Again</span>
          </button>
          <Link
            href="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-stone-200 px-5 py-2.5 text-xs font-bold text-stone-700 hover:bg-stone-50 transition-colors"
          >
            <House weight="bold" className="h-4 w-4" />
            <span>Go Home</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

