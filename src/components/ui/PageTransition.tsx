"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import gsap from "gsap";

export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(contentRef.current, {
        opacity: 0,
        y: 16,
        duration: 0.45,
        ease: "power2.out",
        clearProps: "all",
      });
    }, contentRef);

    return () => ctx.revert();
  }, [pathname]);

  return (
    <div ref={contentRef} className="page-transition min-h-full">
      {children}
    </div>
  );
}
