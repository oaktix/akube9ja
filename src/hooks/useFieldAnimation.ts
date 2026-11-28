"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";

export function useFieldAnimation(inputRef: React.RefObject<HTMLInputElement>) {
  useEffect(() => {
    const input = inputRef.current;
    if (!input) return;

    const handleFocus = () => {
      gsap.to(input, {
        scale: 1.02,
        duration: 0.2,
        ease: "power2.out",
      });
    };

    const handleBlur = () => {
      gsap.to(input, {
        scale: 1,
        duration: 0.2,
        ease: "power2.out",
      });
    };

    input.addEventListener("focus", handleFocus);
    input.addEventListener("blur", handleBlur);

    return () => {
      input.removeEventListener("focus", handleFocus);
      input.removeEventListener("blur", handleBlur);
    };
  }, [inputRef]);
}
