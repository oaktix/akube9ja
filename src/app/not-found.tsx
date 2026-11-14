"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { House, MagnifyingGlass, Warning } from "@phosphor-icons/react";

export default function NotFound() {
  const containerRef = useRef<HTMLDivElement>(null);
  const badgeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current || !badgeRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      // Smooth pop and floating idle animation
      gsap.from(badgeRef.current, {
        scale: 0.4,
        opacity: 0,
        rotation: -10,
        duration: 0.8,
        ease: "back.out(2)",
      });

      gsap.from(".notfound-anim", {
        y: 16,
        opacity: 0,
        duration: 0.5,
        stagger: 0.09,
        delay: 0.2,
        ease: "power2.out",
      });
    }, containerRef);

    return () => ctx.revert();
  }, []);

  return (
          <div
            ref={containerRef}
            className="min-h-[75vh] flex items-center justify-center p-6 bg-[#f5f5f7]"
          >
            <div className="max-w-md w-full rounded-[18px] border border-stone-200 bg-white p-8 sm:p-10 text-center space-y-6 shadow-xs">
              {/* Animated 404 Badge */}
              <div className="relative mx-auto flex items-center justify-center">
                <div
                  ref={badgeRef}
                  className="relative z-10 flex h-20 w-20 items-center justify-center rounded-full bg-brand-50 text-brand-700 font-mono text-2xl font-semibold animate-float border border-brand-200/60 shadow-xs"
                >
                  404
                </div>
                <div className="absolute h-28 w-28 rounded-full bg-brand-100/50 animate-pulse-slow -z-0" />
              </div>

                  <div className="notfound-anim space-y-2">
                    <h2 className="text-xl sm:text-2xl font-semibold text-stone-900 tracking-tight">
                      Page Not Found
                    </h2>
                      <p className="text-xs sm:text-sm text-stone-500 leading-relaxed font-normal">
                        The page or fairly used listing you are looking for does not exist, has expired, or may have found a new owner.
                      </p>
                  </div>

                    <div className="notfound-anim pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
                      <Link
                        href="/"
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-stone-900 px-6 py-2.5 text-xs font-medium text-white hover:bg-stone-800 transition-all active:scale-[0.95]"
                      >
                        <House weight="bold" className="h-4 w-4" />
                        <span>Go Home</span>
                      </Link>
                      <Link
                        href="/marketplace"
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full border border-stone-300 bg-white px-6 py-2.5 text-xs font-medium text-stone-700 hover:bg-stone-50 transition-all active:scale-[0.95]"
                      >
                        <MagnifyingGlass weight="bold" className="h-4 w-4" />
                        <span>Browse Marketplace</span>
                      </Link>
                    </div>
                  </div>
              </div>
              );
}
