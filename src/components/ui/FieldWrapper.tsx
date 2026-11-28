"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";

interface FieldWrapperProps {
  children: React.ReactNode;
  className?: string;
}

export function FieldWrapper({ children, className }: FieldWrapperProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    gsap.from(el, {
      opacity: 0,
      y: 8,
      duration: 0.3,
      ease: "power2.out",
      delay: 0.05,
      clearProps: "all",
    });
  }, []);

  return (
    <div ref={ref} className={`field-focus-anim ${className ?? ""}`}>
      {children}
    </div>
  );
}
