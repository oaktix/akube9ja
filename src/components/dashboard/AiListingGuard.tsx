"use client";

import { ShieldWarning, Warning, Sparkle, CircleNotch, ArrowClockwise, Camera, X } from "@phosphor-icons/react";

interface TextViolationProps {
  reasons: string[];
  offendingSnippet?: string;
  instructions: string;
  onDismiss?: () => void;
}

export function TextViolationAlert({
  reasons,
  offendingSnippet,
  instructions,
  onDismiss,
}: TextViolationProps) {
  if (!reasons || reasons.length === 0) return null;

  return (
    <div
      role="alert"
      className="rounded-2xl border-2 border-rose-500/80 bg-rose-50 p-4 shadow-md space-y-3 animate-in fade-in slide-in-from-top-2 duration-200"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-600 text-white shadow-sm mt-0.5">
          <ShieldWarning weight="fill" className="h-6 w-6" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-black uppercase tracking-wider text-rose-950 flex items-center gap-1.5">
              <span>Listing Blocked: Off-Platform Contact Detected</span>
              <span className="rounded-md bg-rose-200 text-rose-900 text-[10px] font-mono px-1.5 py-0.5">
                AI Security Agent
              </span>
            </h4>
            {onDismiss && (
              <button
                onClick={onDismiss}
                className="text-stone-400 hover:text-stone-700 p-1 rounded-full"
              >
                <X weight="bold" className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <p className="text-xs text-rose-900 font-bold mt-1">
            Akube9ja prohibits sharing contact info to guarantee physical OTP handshake safety:
          </p>

          {/* Detected reasons */}
          <ul className="mt-1.5 space-y-1 text-xs text-rose-800 list-disc list-inside">
            {reasons.map((r, i) => (
              <li key={i} className="font-semibold">{r}</li>
            ))}
          </ul>

          {/* Offending snippet highlight */}
          {offendingSnippet && (
            <div className="mt-2 rounded-xl bg-white/80 border border-rose-200 p-2 text-xs font-mono text-rose-950">
              <span className="text-[10px] font-bold text-rose-500 uppercase block font-sans">
                Offending Pattern Flagged:
              </span>
              <code className="bg-rose-100 text-rose-900 px-1 py-0.5 rounded font-black">
                {offendingSnippet}
              </code>
            </div>
          )}

          {/* Mandatory Order / Directive */}
          <div className="mt-2.5 rounded-xl bg-rose-900 text-white p-3 text-xs leading-relaxed font-semibold">
            <strong className="text-amber-300 uppercase block text-[11px] font-black tracking-wider mb-0.5">
              Order to Seller:
            </strong>
            {instructions}
          </div>
        </div>
      </div>
    </div>
  );
}

interface ImageViolationProps {
  imageIndex: number;
  reason: string;
  cta: string;
  onReplaceImage?: () => void;
  onRemoveImage?: () => void;
}

export function WatermarkViolationCard({
  imageIndex,
  reason,
  cta,
  onReplaceImage,
  onRemoveImage,
}: ImageViolationProps) {
  return (
    <div
      role="alert"
      className="rounded-2xl border-2 border-amber-500 bg-amber-50 p-3.5 shadow-sm space-y-2 animate-in fade-in duration-200"
    >
      <div className="flex items-start gap-2.5">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-600 text-white shadow-xs">
          <Warning weight="bold" className="h-5 w-5" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wider text-amber-950">
              Image #{imageIndex + 1} Rejected: Watermark / Overlay Detected
            </span>
            <span className="rounded bg-amber-200 text-amber-900 text-[9px] font-mono font-bold px-1.5 py-0.5">
              AI Vision Agent
            </span>
          </div>

          <p className="text-xs text-amber-900 font-semibold mt-1">
            {reason}
          </p>

          <p className="text-[11px] text-amber-800 font-bold mt-1 bg-amber-100/70 p-2 rounded-lg border border-amber-200">
            {cta}
          </p>

          <div className="flex items-center gap-2 pt-2">
            {onReplaceImage && (
              <button
                type="button"
                onClick={onReplaceImage}
                className="flex items-center gap-1.5 rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-800 transition-colors shadow-xs"
              >
                <ArrowClockwise weight="bold" className="h-3.5 w-3.5" />
                <span>Replace Photo</span>
              </button>
            )}
            {onRemoveImage && (
              <button
                type="button"
                onClick={onRemoveImage}
                className="rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-100 transition-colors"
              >
                Delete
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

