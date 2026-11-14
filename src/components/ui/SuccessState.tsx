"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { CheckCircle, ArrowRight } from "@phosphor-icons/react";

interface SuccessStateProps {
  title: string;
  description: string;
  action?: {
    label: string;
    href?: string;
    onClick?: () => void;
  };
  details?: React.ReactNode;
  badgeText?: string;
}

export function SuccessState({
  title,
  description,
  action,
  details,
  badgeText = "Success",
}: SuccessStateProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current || !checkRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      // Bouncy celebratory spring pop for checkmark
      gsap.from(checkRef.current, {
        scale: 0.2,
        rotation: -45,
        opacity: 0,
        duration: 0.8,
        ease: "back.out(2.2)",
      });

      gsap.from(".success-content", {
        y: 16,
        opacity: 0,
        duration: 0.5,
        stagger: 0.08,
        delay: 0.2,
        ease: "power2.out",
      });
    }, containerRef);

    return () => ctx.revert();
  }, []);

  return (
    <div
      ref={containerRef}
      className="rounded-[18px] border border-emerald-200 bg-emerald-50/50 p-8 sm:p-10 text-center space-y-4 max-w-lg mx-auto"
    >
      {/* Animated Checkmark Circle */}
      <div className="relative mx-auto flex items-center justify-center">
        <div
          ref={checkRef}
          className="relative z-10 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 shadow-sm"
        >
          <CheckCircle weight="fill" className="h-9 w-9" />
        </div>
        <div className="absolute h-24 w-24 rounded-full bg-emerald-200/40 animate-ping opacity-30 -z-0" />
      </div>

      <div className="success-content space-y-1.5">
        <span className="inline-block rounded-full bg-emerald-100 px-3 py-0.5 text-[11px] font-medium text-emerald-800 uppercase tracking-wider">
          {badgeText}
        </span>
        <h3 className="text-lg sm:text-xl font-semibold text-stone-900 tracking-tight">
          {title}
        </h3>
        <p className="text-xs sm:text-sm text-stone-600 leading-relaxed font-normal max-w-sm mx-auto">
          {description}
        </p>
      </div>

      {details && <div className="success-content pt-2">{details}</div>}

      {action && (
        <div className="success-content pt-2">
          {action.href ? (
            <Link
              href={action.href}
              className="inline-flex items-center gap-2 rounded-full bg-brand-700 hover:bg-brand-800 px-6 py-2.5 text-xs font-medium text-white transition-all active:scale-[0.95]"
            >
              <span>{action.label}</span>
              <ArrowRight weight="bold" className="h-4 w-4" />
            </Link>
          ) : (
            <button
              onClick={action.onClick}
              className="inline-flex items-center gap-2 rounded-full bg-brand-700 hover:bg-brand-800 px-6 py-2.5 text-xs font-medium text-white transition-all active:scale-[0.95]"
            >
              <span>{action.label}</span>
              <ArrowRight weight="bold" className="h-4 w-4" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}

