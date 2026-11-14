"use client";

import { useRef, useState, useCallback } from "react";
import gsap from "gsap";
import { cn } from "@/lib/utils";

interface SpotlightCardProps {
  children: React.ReactNode;
  className?: string;
  spotlightColor?: string;
  enableTilt?: boolean;
}

export function SpotlightCard({
  children,
  className = "",
  spotlightColor = "rgba(0, 135, 81, 0.12)", // Akube9ja Nigerian Forest Green Glow
  enableTilt = true,
}: SpotlightCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [opacity, setOpacity] = useState(0);

  const handlePointerMove = useCallback((clientX: number, clientY: number) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    setPosition({ x, y });

    if (enableTilt && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;
      const rotateX = ((y - centerY) / centerY) * -4; // subtle max 4deg
      const rotateY = ((x - centerX) / centerX) * 4;

      gsap.to(cardRef.current, {
        rotateX,
        rotateY,
        transformPerspective: 900,
        duration: 0.25,
        ease: "power2.out",
        overwrite: "auto",
      });
    }
  }, [enableTilt]);

  const handlePointerLeave = useCallback(() => {
    setOpacity(0);
    if (enableTilt && cardRef.current) {
      gsap.to(cardRef.current, {
        rotateX: 0,
        rotateY: 0,
        duration: 0.45,
        ease: "power2.out",
        overwrite: "auto",
      });
    }
  }, [enableTilt]);

  return (
    <div
      ref={cardRef}
      onMouseMove={(e) => {
        setOpacity(1);
        handlePointerMove(e.clientX, e.clientY);
      }}
      onMouseEnter={() => setOpacity(1)}
      onMouseLeave={handlePointerLeave}
      onTouchStart={(e) => {
        setOpacity(1);
        const touch = e.touches[0];
        if (touch) handlePointerMove(touch.clientX, touch.clientY);
      }}
      onTouchMove={(e) => {
        const touch = e.touches[0];
        if (touch) handlePointerMove(touch.clientX, touch.clientY);
      }}
      onTouchEnd={handlePointerLeave}
      style={{ willChange: "transform" }}
      className={cn(
        "group/card relative overflow-hidden rounded-2xl border border-stone-200/90 bg-white transition-[border-color,box-shadow] duration-200 ease-out",
        "shadow-[0_2px_12px_-4px_rgba(0,0,0,0.04)] hover:shadow-[0_16px_36px_-8px_rgba(0,135,81,0.08)]",
        "hover:border-brand-600/40 active:scale-[0.99] touch-manipulation",
        className
      )}
    >
      {/* High-craft Touch-Responsive Spotlight Glow */}
      <div
        className="pointer-events-none absolute -inset-px transition-opacity duration-300 ease-out z-0"
        style={{
          opacity,
          background: `radial-gradient(380px circle at ${position.x}px ${position.y}px, ${spotlightColor}, transparent 70%)`,
        }}
      />
      
      {/* Content wrapper */}
      <div className="relative z-10 flex flex-col h-full w-full">{children}</div>
    </div>
  );
}
