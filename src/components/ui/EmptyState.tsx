"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, ArrowsClockwise } from "@phosphor-icons/react";

interface EmptyStateProps {
  icon: React.ComponentType<{ className?: string; weight?: any; size?: any }>;
  title: string;
  description: string;
  action?: {
    label: string;
    href?: string;
    onClick?: () => void;
    icon?: React.ComponentType<{ className?: string; weight?: any; size?: any }>;
  };
  secondaryAction?: {
    label: string;
    onClick: () => void;
  };
  suggestions?: {
    label: string;
    onClick: (value: string) => void;
  }[];
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  secondaryAction,
  suggestions,
}: EmptyStateProps) {
  const ActionIcon = action?.icon || ArrowRight;

  return (
    <div className="rounded-[18px] border border-stone-200/90 bg-white p-8 sm:p-12 text-center space-y-4 max-w-2xl mx-auto my-4 animate-in fade-in">
      {/* Icon circle */}
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand-50 text-brand-700">
        <Icon className="h-8 w-8" />
      </div>

      <div className="space-y-1.5 max-w-md mx-auto">
        <h3 className="text-base sm:text-lg font-semibold text-stone-900 tracking-tight">
          {title}
        </h3>
        <p className="text-xs sm:text-sm text-stone-500 leading-relaxed font-normal">
          {description}
        </p>
      </div>

      {/* Primary & Secondary Actions */}
      {(action || secondaryAction) && (
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          {action && (
            action.href ? (
              <Link
                href={action.href}
                className="inline-flex items-center gap-2 rounded-full bg-brand-700 px-5 py-2.5 text-xs font-medium text-white hover:bg-brand-800 transition-all active:scale-[0.95]"
              >
                <span>{action.label}</span>
                <ActionIcon className="h-4 w-4" />
              </Link>
            ) : (
              <button
                onClick={action.onClick}
                className="inline-flex items-center gap-2 rounded-full bg-brand-700 px-5 py-2.5 text-xs font-medium text-white hover:bg-brand-800 transition-all active:scale-[0.95]"
              >
                <span>{action.label}</span>
                <ActionIcon className="h-4 w-4" />
              </button>
            )
          )}

          {secondaryAction && (
            <button
              onClick={secondaryAction.onClick}
              className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-4 py-2.5 text-xs font-medium text-stone-700 hover:bg-stone-50 transition-all active:scale-[0.95]"
            >
              <ArrowsClockwise className="h-3.5 w-3.5 text-stone-500" />
              <span>{secondaryAction.label}</span>
            </button>
          )}
        </div>
      )}

      {/* Suggested Search / Filter Tags */}
      {suggestions && suggestions.length > 0 && (
        <div className="pt-4 border-t border-stone-100 max-w-md mx-auto">
          <span className="text-[11px] font-medium text-stone-400 uppercase tracking-wider block mb-2">
            Try searching:
          </span>
          <div className="flex flex-wrap justify-center gap-1.5">
            {suggestions.map((sug) => (
              <button
                key={sug.label}
                onClick={() => sug.onClick(sug.label)}
                className="rounded-full bg-stone-100 hover:bg-stone-200/80 px-3 py-1 text-xs font-medium text-stone-700 transition-all active:scale-[0.95]"
              >
                {sug.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
