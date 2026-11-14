"use client";

import { useRef } from "react";
import gsap from "gsap";
import { cn } from "@/lib/utils";

export function MagneticButton({
  children,
  className = "",
  onClick,
  disabled = false,
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  disabled?: boolean;
}) {
  const btnRef = useRef<HTMLButtonElement>(null);

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (disabled || !btnRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const { clientX, clientY, currentTarget } = e;
    const { left, top, width, height } = currentTarget.getBoundingClientRect();
    const x = (clientX - (left + width / 2)) * 0.28;
    const y = (clientY - (top + height / 2)) * 0.28;

    gsap.to(btnRef.current, { x, y, duration: 0.22, ease: "power2.out", overwrite: "auto" });
  };

  const handleMouseLeave = () => {
    if (disabled || !btnRef.current) return;
    gsap.to(btnRef.current, { x: 0, y: 0, duration: 0.5, ease: "elastic.out(1, 0.4)", overwrite: "auto" });
  };

  const handleTouchStart = () => {
    if (disabled || !btnRef.current) return;
    gsap.to(btnRef.current, { scale: 0.96, duration: 0.12, ease: "power2.out" });
  };

  const handleTouchEnd = () => {
    if (disabled || !btnRef.current) return;
    gsap.to(btnRef.current, { scale: 1, duration: 0.35, ease: "elastic.out(1, 0.5)" });
  };

  return (
    <button
      ref={btnRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "relative inline-flex items-center justify-center font-medium transition-colors duration-150 active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none touch-manipulation select-none",
        className
      )}
    >
      {children}
    </button>
  );
}
