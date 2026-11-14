"use client";

import { Warning, ArrowsClockwise } from "@phosphor-icons/react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="bg-stone-50 text-stone-900 min-h-screen flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-[18px] border border-stone-200 bg-white p-8 text-center space-y-4 shadow-xl">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-100 text-rose-600">
            <Warning weight="bold" className="h-7 w-7" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-stone-900 tracking-tight">
              Application Error
            </h2>
            <p className="text-xs text-stone-500 mt-1">
              A critical layout error occurred. Please reload to restore the session.
            </p>
          </div>
          <div className="pt-2">
            <button
              onClick={() => reset()}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-brand-800 transition-colors"
            >
              <ArrowsClockwise weight="bold" className="h-4 w-4" />
              <span>Reload Application</span>
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}

