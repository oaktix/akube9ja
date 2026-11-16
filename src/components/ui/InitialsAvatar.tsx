"use client";

import { getInitials } from "@/lib/utils";

interface InitialsAvatarProps {
  name: string;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}

const SIZE_CLASSES: Record<string, string> = {
  sm: "h-8 w-8 text-[10px]",
  md: "h-12 w-12 text-xs",
  lg: "h-16 w-16 text-sm",
  xl: "h-24 w-24 text-base",
};

const AVATAR_COLORS = [
  "bg-brand-100 text-brand-700",
  "bg-emerald-100 text-emerald-700",
  "bg-amber-100 text-amber-700",
  "bg-rose-100 text-rose-700",
  "bg-indigo-100 text-indigo-700",
  "bg-teal-100 text-teal-700",
  "bg-violet-100 text-violet-700",
  "bg-cyan-100 text-cyan-700",
];

export function InitialsAvatar({ name, size = "md", className }: InitialsAvatarProps) {
  const initials = getInitials(name);
  // Deterministic color based on name so the same user always gets the same color
  const colorIndex = name.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0) % AVATAR_COLORS.length;

  return (
    <div
      className={`flex items-center justify-center rounded-full font-semibold select-none ${SIZE_CLASSES[size]} ${AVATAR_COLORS[colorIndex]} ${className || ""}`}
    >
      {initials}
    </div>
  );
}
