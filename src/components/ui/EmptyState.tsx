"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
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
  const containerRef = useRef<HTMLDivElement>(null);
  const iconRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current || !iconRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      // Gentle spring pop on mount
      gsap.from(iconRef.current, {
        scale: 0.6,
        opacity: 0,
        duration: 0.7,
        ease: "back.out(1.8)",
      });

      gsap.from(".empty-content", {
        y: 12,
        opacity: 0,
        duration: 0.5,
        stagger: 0.08,
        delay: 0.15,
        ease: "power2.out",
      });
    }, containerRef);

    return () => ctx.revert();
  }, []);

  return (
        <div
          ref={containerRef}
          className="rounded-[18px] border border-stone-200/90 bg-white p-8 sm:p-12 text-center space-y-4 max-w-2xl mx-auto my-4 shadow-xs"
        >
          {/* Animated icon circle with floating motion and breathing ring */}
          <div className="relative mx-auto flex items-center justify-center">
            <div
              ref={iconRef}
              className="relative z-10 flex h-16 w-16 items-center justify-center rounded-full bg-brand-50 text-brand-700 animate-float"
            >
              <Icon className="h-8 w-8" />
            </div>
            <div className="absolute h-20 w-20 rounded-full bg-brand-100/50 animate-pulse-slow -z-0" />
          </div>

            <div className="empty-content space-y-1.5 max-w-md mx-auto">
              <h3 className="text-base sm:text-lg font-semibold text-stone-900 tracking-tight">
                {title}
              </h3>
              <p className="text-xs sm:text-sm text-stone-500 leading-relaxed font-normal">
                {description}
              </p>
            </div>

            {/* Primary & Secondary Actions */}
            {(action || secondaryAction) && (
                <div className="empty-content flex flex-wrap items-center justify-center gap-3 pt-2">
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
                    <div className="empty-content pt-4 border-t border-stone-100 max-w-md mx-auto">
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
