import { cn } from "@/lib/utils";

export function ShimmerBadge({
  text,
  variant = "emerald",
  className = "",
}: {
  text: string;
  variant?: "emerald" | "terracotta" | "dark";
  className?: string;
}) {
  const styles = {
    emerald: "bg-brand-50 text-brand-700 border-brand-200",
    terracotta: "bg-terracotta-50 text-terracotta-700 border-terracotta-200",
    dark: "bg-stone-900 text-stone-100 border-stone-800",
  };

  return (
    <span
      className={cn(
        "relative inline-flex items-center overflow-hidden rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide",
        styles[variant],
        className
      )}
    >
      <span className="relative z-10">{text}</span>
      <span className="pointer-events-none absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/40 to-transparent" />
    </span>
  );
}
