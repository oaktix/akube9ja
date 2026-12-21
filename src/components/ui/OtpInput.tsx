"use client";

import { useState, useEffect, useRef } from "react";
import gsap from "gsap";

interface OtpInputProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  autoFocus?: boolean;
  error?: boolean;
  className?: string;
}

export function OtpInput({
  value,
  onChange,
  disabled = false,
  autoFocus = false,
  error = false,
  className = "",
}: OtpInputProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const inputsRef = useRef<HTMLInputElement[]>([]);
  const [isFilled, setIsFilled] = useState<boolean[]>([false, false, false, false, false, false]);

  useEffect(() => {
    const filled = value.split("").map((_, i) => i < value.length && value[i] !== "");
    setIsFilled(filled);
  }, [value]);

  useEffect(() => {
    if (error && containerRef.current) {
      gsap.fromTo(
        containerRef.current,
        { x: 0 },
        {
          keyframes: [
            { x: -6, duration: 0.06 },
            { x: 6, duration: 0.06 },
            { x: -4, duration: 0.06 },
            { x: 4, duration: 0.06 },
            { x: 0, duration: 0.06 },
          ],
          ease: "power2.out",
        }
      );
    }
  }, [error]);

  const handleInput = (e: React.ChangeEvent<HTMLInputElement>, index: number) => {
    const input = e.target;
    let val = input.value.replace(/\D/g, "");

    if (val.length > 1) {
      val = val.charAt(0);
    }

    input.value = val;
    const newValue = value.split("");
    newValue[index] = val;
    onChange(newValue.join(""));

    if (val && inputsRef.current[index]) {
      gsap.fromTo(
        inputsRef.current[index],
        { scale: 0.85 },
        { scale: 1, duration: 0.25, ease: "back.out(2)" }
      );
    }

    // Auto-focus next input if a digit was entered
    if (val && index < 5) {
      const next = inputsRef.current[index + 1];
      if (next) next.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, index: number) => {
    const target = e.target as HTMLInputElement;
    if (e.key === "Backspace") {
      if (!target.value && index > 0) {
        const prev = inputsRef.current[index - 1];
        if (prev) prev.focus();
      }
      const newValue = value.split("");
      newValue[index] = "";
      onChange(newValue.join(""));
    }
    if (e.key === "ArrowLeft" && index > 0) {
      const prev = inputsRef.current[index - 1];
      if (prev) prev.focus();
    }
    if (e.key === "ArrowRight" && index < 5) {
      const next = inputsRef.current[index + 1];
      if (next) next.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasteData = e.clipboardData.getData("Text").replace(/\D/g, "").slice(0, 6);
    const newValue = pasteData.padEnd(6, "").split("");
    onChange(newValue.join(""));
    setTimeout(() => {
      const lastFocus = inputsRef.current[Math.min(pasteData.length - 1, 5)];
      if (lastFocus) lastFocus.focus();
    }, 0);
  };

  return (
    <div ref={containerRef} className={`flex items-center gap-2 ${className}`}>
      {[0, 1, 2, 3, 4, 5].map((index) => {
        const digit = value[index] || "";
        return (
          <input
            key={index}
            ref={(el) => {
              if (el) inputsRef.current[index] = el;
            }}
            type="tel"
            maxLength={1}
            value={digit}
            disabled={disabled}
            autoComplete="one-time-code"
            autoFocus={autoFocus && index === 0}
            onChange={(e) => handleInput(e, index)}
            onKeyDown={(e) => handleKeyDown(e, index)}
            onPaste={handlePaste}
            className={`w-8 h-10 rounded-xl text-center text-2xl font-mono font-bold ${
              disabled
                ? "bg-stone-100 border-stone-200 text-stone-500 cursor-not-allowed"
                : "bg-white border-2 border-stone-300 text-stone-900 focus:border-brand-700 focus:outline-none transition-colors"
            } ${
              digit ? "bg-brand-50 text-brand-800 border-brand-300" : ""
            }`}
          />
        );
      })}
    </div>
  );
}
