"use client";

import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface AkubeLogoProps {
  variant?: "on-light" | "on-dark" | "on-orange";
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
  href?: string;
  showTextOnly?: boolean;
}

export function AkubeLogo({
  variant = "on-light",
  size = "md",
  className = "",
  href = "/",
}: AkubeLogoProps) {
  // Dimensions based on ~4.27 : 1 aspect ratio (1165 x 273)
  const sizes = {
    sm: { width: 110, height: 26 },
    md: { width: 136, height: 32 },
    lg: { width: 170, height: 40 },
    xl: { width: 215, height: 50 },
  };

  const { width, height } = sizes[size];

  // Select exact logo based on background per user instructions
  let logoSrc = "/brand/logo-for-white-bg-cropped.png";
  if (variant === "on-dark") {
    logoSrc = "/brand/logo-for-black-bg-cropped.png";
  } else if (variant === "on-orange") {
    logoSrc = "/brand/logo-for-orange-bg-cropped.png";
  }

  const logoImg = (
    <div className={cn("relative inline-flex items-center", className)}>
      <Image
        src={logoSrc}
        alt="Akube9ja"
        width={width}
        height={height}
        priority
        className="h-auto object-contain select-none"
        style={{ width: `${width}px` }}
      />
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="inline-flex items-center focus:outline-none">
        {logoImg}
      </Link>
    );
  }

  return logoImg;
}

