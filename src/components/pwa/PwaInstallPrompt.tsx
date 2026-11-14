"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { 
  X, 
  DownloadSimple, 
  ShareNetwork, 
  PlusSquare, 
  DeviceMobile, 
  CheckCircle 
} from "@phosphor-icons/react";

interface PwaInstallPromptProps {
  onDismiss: () => void;
}

export function PwaInstallPrompt({ onDismiss }: PwaInstallPromptProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  useEffect(() => {
    // 1. Check if running in standalone mode (already installed & opened as PWA)
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as any).standalone === true ||
      document.referrer.includes("android-app://");

    if (isStandalone) {
      // Never show in PWA!
      return;
    }

    // 2. Check if iOS device
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isAppleIos = /iphone|ipad|ipod/.test(userAgent);
    setIsIos(isAppleIos);

    // 3. Listen for Android / Chrome install prompt
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setIsOpen(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);

    // For iOS and browsers where beforeinstallprompt doesn't fire immediately, show prompt after 1.5s
    const timer = setTimeout(() => {
      setIsOpen(true);
    }, 1500);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      clearTimeout(timer);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const choiceResult = await deferredPrompt.userChoice;
      if (choiceResult.outcome === "accepted") {
        setIsOpen(false);
        onDismiss();
      }
      setDeferredPrompt(null);
    }
  };

  const handleClose = () => {
    setIsOpen(false);
    onDismiss(); // Triggers the push notification prompt immediately after!
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Install Akube9ja App"
      className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:bottom-6 sm:max-w-md z-[9990] animate-in fade-in slide-in-from-bottom-6 duration-300"
    >
      <div className="relative overflow-hidden rounded-[22px] border-2 border-brand-500/30 bg-white/95 backdrop-blur-xl p-5 sm:p-6 shadow-[0_20px_50px_-10px_rgba(250,109,16,0.3)] space-y-4">
        {/* Close Button */}
        <button
          onClick={handleClose}
          aria-label="Close install prompt"
          className="absolute top-4 right-4 rounded-full p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700 transition-colors"
        >
          <X weight="bold" className="h-4 w-4" />
        </button>

        {/* Brand Header */}
        <div className="flex items-center gap-3 pr-8">
          <div className="relative h-12 w-12 rounded-2xl overflow-hidden bg-brand-50 border border-brand-200 shrink-0 flex items-center justify-center p-1.5 shadow-sm">
            <Image
              src="/brand/favicon-dark.png"
              alt="Akube9ja"
              width={40}
              height={40}
              className="object-contain"
            />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-stone-900 leading-tight">
              Install Akube9ja App
            </h3>
            <p className="text-[11px] text-stone-500 mt-0.5">
              Nigeria&apos;s Verified Home for Pre-loved Items
            </p>
          </div>
        </div>

        {/* Body & Instructions */}
        {isIos ? (
          <div className="rounded-2xl border border-brand-200 bg-brand-50/70 p-3.5 space-y-2 text-xs text-stone-800">
            <div className="font-bold text-brand-900 flex items-center gap-1.5">
              <DeviceMobile weight="bold" className="h-4 w-4 text-brand-700" />
              <span>iPhone / iPad Setup Instructions:</span>
            </div>
            <ol className="space-y-1.5 pl-5 list-decimal text-[11px] text-stone-700 font-medium">
              <li>
                Tap the <strong>Share</strong> button <ShareNetwork weight="bold" className="inline h-3.5 w-3.5 text-brand-700 mx-0.5" /> at the bottom of Safari.
              </li>
              <li>
                Scroll down and select <strong>&quot;Add to Home Screen&quot;</strong> <PlusSquare weight="bold" className="inline h-3.5 w-3.5 text-brand-700 mx-0.5" />.
              </li>
              <li>
                Tap <strong>Add</strong> at the top right to install the full app experience.
              </li>
            </ol>
          </div>
        ) : (
          <p className="text-xs text-stone-600 leading-relaxed font-normal">
            Install Akube9ja on your device for instant offline access, real-time offer notifications, and safe 6-digit collection handshakes.
          </p>
        )}

        {/* Action Buttons */}
        <div className="flex items-center gap-2 pt-1">
          {!isIos && (
            <button
              onClick={handleInstallClick}
              className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-brand-700 py-3 px-4 text-xs font-bold text-white shadow-md hover:bg-brand-800 transition-colors"
            >
              <DownloadSimple weight="bold" className="h-4 w-4" />
              <span>Install App Now</span>
            </button>
          )}

          <button
            onClick={handleClose}
            className={`${
              isIos ? "w-full" : "flex-1"
            } rounded-xl border border-stone-200 bg-stone-50 py-3 px-4 text-xs font-bold text-stone-700 hover:bg-stone-100 transition-colors text-center`}
          >
            {isIos ? "Got It" : "Maybe Later"}
          </button>
        </div>
      </div>
    </div>
  );
}


