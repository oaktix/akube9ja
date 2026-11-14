"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

export function PwaSplashScreen() {
  const [isPwa, setIsPwa] = useState(false);
  const [showSplash, setShowSplash] = useState(false);
  const [fadeOut, setFadeOut] = useState(false);

  useEffect(() => {
    // Detect standalone PWA mode
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as any).standalone === true ||
      document.referrer.includes("android-app://");

    if (isStandalone) {
      setIsPwa(true);
      setShowSplash(true);

      // Start fade out after 1200ms
      const fadeTimer = setTimeout(() => {
        setFadeOut(true);
      }, 1300);

      // Remove splash completely after 1600ms
      const removeTimer = setTimeout(() => {
        setShowSplash(false);
      }, 1650);

      return () => {
        clearTimeout(fadeTimer);
        clearTimeout(removeTimer);
      };
    }
  }, []);

  if (!showSplash || !isPwa) return null;

  return (
    <div
      role="dialog"
      aria-label="Akube9ja Splash Screen"
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#FA6D10] text-white select-none transition-opacity duration-300 ease-out ${
        fadeOut ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
      style={{
        width: "100vw",
        height: "100dvh",
      }}
    >
      {/* Animated Brand Logo on Orange Background per instructions */}
      <div className="relative flex flex-col items-center gap-6 animate-in fade-in zoom-in-95 duration-500">
        <div className="relative w-64 sm:w-80 h-20 transition-transform duration-700 ease-in-out hover:scale-105 animate-pulse">
          <Image
            src="/brand/logo-for-orange-bg-cropped.png"
            alt="Akube9ja"
            fill
            priority
            className="object-contain"
            sizes="(max-width: 640px) 256px, 320px"
          />
        </div>

        {/* Minimal tactile loader bar */}
        <div className="w-32 h-1 rounded-full bg-white/20 overflow-hidden">
          <div className="h-full bg-white rounded-full animate-shimmer" />
        </div>

        <p className="text-[11px] font-semibold tracking-wider uppercase text-white/90">
          Nigeria&apos;s Verified Home for Pre-loved Items
        </p>
      </div>
    </div>
  );
}

