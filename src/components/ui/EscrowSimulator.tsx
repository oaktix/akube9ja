"use client";

import { useState } from "react";
import gsap from "gsap";
import {
  ShieldCheck,
  Lock,
  Key,
  CheckCircle,
  MapPin,
  DeviceMobile,
  ArrowRight,
  Sparkle,
  ArrowClockwise,
} from "@phosphor-icons/react";

export function EscrowSimulator() {
  const [activeStep, setActiveStep] = useState<1 | 2 | 3>(1);
  const [isLocked, setIsLocked] = useState(false);
  const [testResults, setTestResults] = useState({
    battery: false,
    icloud: false,
    screen: false,
  });
  const [otpCode, setOtpCode] = useState<string[]>([]);
  const [isDisbursed, setIsDisbursed] = useState(false);

  const handleLockFunds = () => {
    setIsLocked(true);
    setTimeout(() => {
      setActiveStep(2);
    }, 600);
  };

  const handleTestFeature = (key: "battery" | "icloud" | "screen") => {
    setTestResults((prev) => {
      const next = { ...prev, [key]: true };
      if (next.battery && next.icloud && next.screen) {
        setTimeout(() => setActiveStep(3), 500);
      }
      return next;
    });
  };

  const handlePressKey = (num: string) => {
    if (otpCode.length < 6 && !isDisbursed) {
      const next = [...otpCode, num];
      setOtpCode(next);
      if (next.length === 6) {
        setTimeout(() => {
          setIsDisbursed(true);
        }, 500);
      }
    }
  };

  const handleReset = () => {
    setActiveStep(1);
    setIsLocked(false);
    setTestResults({ battery: false, icloud: false, screen: false });
    setOtpCode([]);
    setIsDisbursed(false);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="rounded-[18px] border border-stone-200/90 bg-white p-6 sm:p-10">
        <div className="max-w-2xl mb-8 space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1 text-xs font-medium text-brand-800 border border-brand-200/60">
            <Sparkle weight="fill" className="h-3.5 w-3.5 text-brand-600" />
            <span>Interactive Protocol Sandbox</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-semibold text-stone-900 tracking-tight">
            Try the handshake before you trade
          </h2>
          <p className="text-xs sm:text-sm text-stone-500 leading-relaxed font-normal">
            Test the live 3-step escrow experience right here. See how buyer funds remain safely locked until in-person physical inspection is approved.
          </p>
        </div>

        {/* Step Navigation Bar */}
        <div className="grid grid-cols-3 gap-2 border-b border-stone-200 pb-4 mb-6">
          <button
            onClick={() => setActiveStep(1)}
            className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-medium transition-all ${
              activeStep === 1
                ? "bg-brand-50 text-brand-900 border border-brand-300 shadow-2xs"
                : "text-stone-500 hover:text-stone-900"
            }`}
          >
            <Lock className="h-4 w-4" />
            <span className="hidden sm:inline">1. Fund Escrow</span>
            <span className="sm:hidden">1. Escrow</span>
          </button>

          <button
            onClick={() => setActiveStep(2)}
            className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-medium transition-all ${
              activeStep === 2
                ? "bg-brand-50 text-brand-900 border border-brand-300 shadow-2xs"
                : "text-stone-500 hover:text-stone-900"
            }`}
          >
            <MapPin className="h-4 w-4" />
            <span className="hidden sm:inline">2. In-Person Test</span>
            <span className="sm:hidden">2. Test</span>
          </button>

          <button
            onClick={() => setActiveStep(3)}
            className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-medium transition-all ${
              activeStep === 3
                ? "bg-brand-50 text-brand-900 border border-brand-300 shadow-2xs"
                : "text-stone-500 hover:text-stone-900"
            }`}
          >
            <Key className="h-4 w-4" />
            <span className="hidden sm:inline">3. OTP Handshake</span>
            <span className="sm:hidden">3. OTP</span>
          </button>
        </div>

        {/* Interactive Interactive Sandbox Frame */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Explanation Column */}
          <div className="lg:col-span-5 space-y-4">
            {activeStep === 1 && (
              <div className="space-y-3 animate-in fade-in duration-300">
                <span className="text-[11px] font-semibold text-brand-700 uppercase tracking-wider">
                  Step 1 &bull; Zero Upfront Risk
                </span>
                <h3 className="text-xl font-semibold text-stone-900">
                  Buyer funds the escrow settlement account
                </h3>
                <p className="text-xs sm:text-sm text-stone-600 leading-relaxed font-normal">
                  You never transfer money to a seller&apos;s personal bank account. Payment is authorized from your wallet and locked in a regulated settlement ledger. The seller sees that payment is 100% secured before agreeing to meet.
                </p>
                <div className="pt-2">
                  <button
                    onClick={handleLockFunds}
                    disabled={isLocked}
                    className="inline-flex items-center gap-2 rounded-xl bg-brand-700 px-5 py-2.5 text-xs font-medium text-white hover:bg-brand-800 transition-all active:scale-[0.98] disabled:opacity-50 shadow-xs"
                  >
                    <Lock className="h-4 w-4" />
                    <span>{isLocked ? "Funds Locked in Escrow" : "Simulate Escrow Lock (â‚¦750,000)"}</span>
                  </button>
                </div>
              </div>
            )}

            {activeStep === 2 && (
              <div className="space-y-3 animate-in fade-in duration-300">
                <span className="text-[11px] font-semibold text-brand-700 uppercase tracking-wider">
                  Step 2 &bull; Physical Inspection
                </span>
                <h3 className="text-xl font-semibold text-stone-900">
                  Inspect in person at a public location
                </h3>
                <p className="text-xs sm:text-sm text-stone-600 leading-relaxed font-normal">
                  Meet in Ikeja City Mall, Yaba, or Banex Plaza Abuja. Power on the device, check battery health, test ports, screen responsiveness, and ensure no iCloud or MDM locks. Tap each test below to simulate physical inspection.
                </p>
                <div className="flex flex-wrap gap-2 pt-2">
                  <button
                    onClick={() => handleTestFeature("battery")}
                    className={`px-3.5 py-2 rounded-xl text-xs font-medium border transition-all active:scale-[0.98] ${
                      testResults.battery
                        ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                        : "bg-white border-stone-200 text-stone-700 hover:bg-stone-50"
                    }`}
                  >
                    {testResults.battery ? "âœ“ Battery Health: 92%" : "Test Battery Health"}
                  </button>

                  <button
                    onClick={() => handleTestFeature("icloud")}
                    className={`px-3.5 py-2 rounded-xl text-xs font-medium border transition-all active:scale-[0.98] ${
                      testResults.icloud
                        ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                        : "bg-white border-stone-200 text-stone-700 hover:bg-stone-50"
                    }`}
                  >
                    {testResults.icloud ? "âœ“ iCloud: Clean & Ready" : "Check iCloud Lock"}
                  </button>

                  <button
                    onClick={() => handleTestFeature("screen")}
                    className={`px-3.5 py-2 rounded-xl text-xs font-medium border transition-all active:scale-[0.98] ${
                      testResults.screen
                        ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                        : "bg-white border-stone-200 text-stone-700 hover:bg-stone-50"
                    }`}
                  >
                    {testResults.screen ? "âœ“ Screen: Original OLED" : "Test Screen & Touch"}
                  </button>
                </div>
              </div>
            )}

            {activeStep === 3 && (
              <div className="space-y-3 animate-in fade-in duration-300">
                <span className="text-[11px] font-semibold text-brand-700 uppercase tracking-wider">
                  Step 3 &bull; Instant Handshake
                </span>
                <h3 className="text-xl font-semibold text-stone-900">
                  Release your 6-digit collection OTP
                </h3>
                <p className="text-xs sm:text-sm text-stone-600 leading-relaxed font-normal">
                  Condition is approved. You reveal your 6-digit OTP code to the seller. As soon as the seller types the code, payment unlocks instantly into their Nigerian bank account. Zero delays. Zero bounced transfers.
                </p>
                <div className="pt-2 flex items-center gap-3">
                  <button
                    onClick={() => {
                      setOtpCode(["4", "8", "2", "9", "1", "0"]);
                      setTimeout(() => setIsDisbursed(true), 400);
                    }}
                    className="rounded-xl bg-brand-700 px-4 py-2 text-xs font-medium text-white hover:bg-brand-800 transition-all active:scale-[0.98] shadow-xs"
                  >
                    Auto-Fill 6-Digit Code
                  </button>
                  <button
                    onClick={handleReset}
                    className="flex items-center gap-1.5 text-xs font-medium text-stone-500 hover:text-stone-900"
                  >
                    <ArrowClockwise className="h-3.5 w-3.5" />
                    <span>Start Over</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right Simulated Interactive Mobile Screen */}
          <div className="lg:col-span-7 flex justify-center">
            <div className="w-full max-w-sm rounded-[2.5rem] border-4 border-stone-800 bg-stone-900 p-3 shadow-2xl">
              <div className="relative rounded-[2rem] bg-stone-50 p-5 min-h-[420px] flex flex-col justify-between overflow-hidden border border-stone-200">
                {/* Phone Speaker Notch */}
                <div className="mx-auto h-4 w-28 rounded-full bg-stone-800 mb-3" />

                {/* Simulated Screen Content */}
                {activeStep === 1 && (
                  <div className="space-y-4 my-auto">
                    <div className="text-center space-y-1">
                      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
                        <Lock className="h-6 w-6" />
                      </div>
                      <div className="text-sm font-semibold text-stone-900">
                        Apple iPhone 14 Pro 128GB
                      </div>
                      <div className="text-xs text-stone-500">Ikeja City Mall &bull; Lagos</div>
                      <div className="text-xl font-bold text-stone-900 pt-1">
                        â‚¦750,000
                      </div>
                    </div>

                    <div className="rounded-xl border border-stone-200 bg-white p-3.5 text-center space-y-2">
                      <span className="text-[11px] text-stone-500 block">
                        Wallet Balance: â‚¦920,000
                      </span>
                      <button
                        onClick={handleLockFunds}
                        className={`w-full py-2.5 rounded-xl text-xs font-medium text-white transition-all active:scale-[0.98] ${
                          isLocked
                            ? "bg-emerald-600 shadow-xs"
                            : "bg-brand-700 hover:bg-brand-800 shadow-sm"
                        }`}
                      >
                        {isLocked ? "âœ“ Escrow Locked with PIN" : "Sign & Lock Escrow"}
                      </button>
                    </div>
                  </div>
                )}

                {activeStep === 2 && (
                  <div className="space-y-4 my-auto">
                    <div className="rounded-xl bg-brand-50 border border-brand-200 p-3 text-center">
                      <div className="text-xs font-semibold text-brand-900">
                        Inspection Handover Active
                      </div>
                      <span className="text-[11px] text-brand-700">
                        Meeting at Ikeja City Mall, Lagos
                      </span>
                    </div>

                    <div className="space-y-2">
                      <div
                        onClick={() => handleTestFeature("battery")}
                        className={`p-3 rounded-xl border text-xs cursor-pointer transition-colors flex items-center justify-between ${
                          testResults.battery
                            ? "bg-emerald-50 border-emerald-300 text-emerald-900"
                            : "bg-white border-stone-200 text-stone-700"
                        }`}
                      >
                        <span>Battery Maximum Capacity</span>
                        <span className="font-semibold">{testResults.battery ? "92% (Normal)" : "Tap to test"}</span>
                      </div>

                      <div
                        onClick={() => handleTestFeature("icloud")}
                        className={`p-3 rounded-xl border text-xs cursor-pointer transition-colors flex items-center justify-between ${
                          testResults.icloud
                            ? "bg-emerald-50 border-emerald-300 text-emerald-900"
                            : "bg-white border-stone-200 text-stone-700"
                        }`}
                      >
                        <span>Apple ID &amp; iCloud Lock</span>
                        <span className="font-semibold">{testResults.icloud ? "Clean & Unlocked" : "Tap to check"}</span>
                      </div>

                      <div
                        onClick={() => handleTestFeature("screen")}
                        className={`p-3 rounded-xl border text-xs cursor-pointer transition-colors flex items-center justify-between ${
                          testResults.screen
                            ? "bg-emerald-50 border-emerald-300 text-emerald-900"
                            : "bg-white border-stone-200 text-stone-700"
                        }`}
                      >
                        <span>Screen / True Tone / Face ID</span>
                        <span className="font-semibold">{testResults.screen ? "Verified Genuine" : "Tap to test"}</span>
                      </div>
                    </div>
                  </div>
                )}

                {activeStep === 3 && (
                  <div className="space-y-4 my-auto">
                    {isDisbursed ? (
                      <div className="text-center space-y-2 animate-in zoom-in-95 duration-300 py-4">
                        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                          <CheckCircle weight="fill" className="h-8 w-8" />
                        </div>
                        <h4 className="text-base font-semibold text-stone-900">
                          Payment Disbursed!
                        </h4>
                        <p className="text-xs text-stone-500 max-w-[220px] mx-auto">
                          â‚¦750,000 sent to Seller&apos;s verified bank account via instant settlement.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="text-center">
                          <span className="text-[11px] text-stone-400 font-medium">Enter 6-Digit OTP</span>
                          <div className="flex justify-center gap-2 mt-2">
                            {[0, 1, 2, 3, 4, 5].map((idx) => (
                              <div
                                key={idx}
                                className={`h-10 w-9 rounded-lg border flex items-center justify-center text-sm font-bold font-mono transition-colors ${
                                  otpCode[idx]
                                    ? "border-brand-600 bg-brand-50 text-brand-900"
                                    : "border-stone-300 bg-white text-stone-400"
                                }`}
                              >
                                {otpCode[idx] || "â€¢"}
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Numeric Keypad for simulation */}
                        <div className="grid grid-cols-3 gap-1.5 pt-2">
                          {["1", "2", "3", "4", "5", "6", "7", "8", "9", "C", "0", "OK"].map((key) => (
                            <button
                              key={key}
                              onClick={() => {
                                if (key === "C") setOtpCode([]);
                                else if (key === "OK") {
                                  if (otpCode.length === 6) setIsDisbursed(true);
                                } else handlePressKey(key);
                              }}
                              className="h-10 rounded-xl bg-white border border-stone-200 text-xs font-semibold text-stone-800 hover:bg-stone-100 transition-colors active:scale-[0.95]"
                            >
                              {key}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Phone Bottom Home Bar */}
                <div className="mx-auto h-1 w-24 rounded-full bg-stone-300 mt-2" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


