"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { 
  ShoppingBag, 
  SignIn,
  List,
  X,
  Tag,
  Info,
  CurrencyNgn,
  SquaresFour,
  ArrowRight
} from "@phosphor-icons/react";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { AkubeLogo } from "@/components/ui/AkubeLogo";
import { InitialsAvatar } from "@/components/ui/InitialsAvatar";

export function Navbar() {
  const pathname = usePathname();
  const { user, role, isAdmin } = useAuth();
  const homeHref = isAdmin ? "/admin" : "/dashboard";
  const { cartCount } = useCart();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Dashboard, admin, and dedicated auth modes have their own self-contained headers
  if (
    pathname && (
      pathname.startsWith("/dashboard") || 
      pathname.startsWith("/admin") || 
      pathname === "/login" || 
      pathname === "/signup" || 
      pathname === "/onboarding"
    )
  ) {
    return null;
  }

  const navLinks = [
    { label: "Marketplace", href: "/marketplace" },
    { label: "How It Works", href: "/how-it-works" },
    { label: "Pricing", href: "/pricing" },
    { label: "About Us", href: "/about" },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[#e0e0e0]/80 bg-white/80 backdrop-blur-xl transition-all">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-4 py-2.5 sm:px-6">
          {/* Brand Logo */}
          <div className="flex items-center gap-7">
            <AkubeLogo variant="on-light" size="md" href="/" />

            {/* Desktop Navigation Menu: Apple quiet text links */}
            <nav className="hidden md:flex items-center gap-1">
              {navLinks.map((link) => {
                const isActive = pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`rounded-full px-3.5 py-1.5 text-[13px] tracking-tight transition-colors ${
                      isActive
                        ? "text-brand-600 font-medium bg-brand-50/70"
                        : "text-stone-600 hover:text-stone-900 font-normal"
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Right Action Controls */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            {/* Sell CTA button: Apple Pill */}
            {!isAdmin && (
            <Link
              href="/dashboard/sell"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-stone-300 bg-white px-4 py-1.5 text-[13px] font-normal text-stone-800 hover:bg-stone-50 transition-all active:scale-[0.96]"
            >
              <Tag className="h-3.5 w-3.5 text-brand-600" />
              <span>Sell Pre-Loved</span>
            </Link>
            )}

            {/* Bag Icon: Apple circular control chip */}
            {!isAdmin && (
            <Link
              href="/checkout"
              className="relative flex h-9 w-9 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-700 hover:bg-stone-50 active:scale-[0.96] transition-all"
              title="My Bag"
            >
              <ShoppingBag className="h-4 w-4" />
              {cartCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-brand-500 text-[9px] font-medium text-white shadow-2xs">
                  {cartCount}
                </span>
              )}
            </Link>
            )}

            {/* Auth Sign In or Profile */}
            {role === "guest" || !user ? (
              <Link
                href="/login"
                className="flex items-center gap-1.5 rounded-full bg-brand-500 hover:bg-brand-600 px-5 py-1.5 text-[13px] font-normal text-white shadow-xs active:scale-[0.96] transition-all"
              >
                <SignIn className="h-3.5 w-3.5" />
                <span>Sign In</span>
              </Link>
            ) : (
              <Link
                href={homeHref}
                className="flex items-center gap-2 rounded-full border border-stone-200 bg-white px-3 py-1 hover:bg-stone-50 transition-all active:scale-[0.96]"
              >
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-100 text-brand-800 font-semibold text-xs overflow-hidden">
                  {user.avatar ? (
                    <img src={user.avatar} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <InitialsAvatar name={user.name} size="sm" className="h-6 w-6 text-[10px]" />
                  )}
                </div>
                <span className="text-[13px] font-normal text-stone-800 hidden sm:inline truncate max-w-[100px]">
                  {user.name.split(" ")[0]}
                </span>
              </Link>
            )}

            {/* Mobile Hamburger Drawer Trigger */}
            <button
              onClick={() => setIsMobileMenuOpen(true)}
              aria-label="Open mobile menu"
              className="md:hidden flex items-center justify-center rounded-xl border border-stone-200 bg-white p-2.5 text-stone-700 hover:bg-stone-50"
            >
              <List weight="bold" className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* MOBILE SLIDE-OUT DRAWER MENU */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden animate-in fade-in duration-200">
          {/* Backdrop */}
          <div
            onClick={() => setIsMobileMenuOpen(false)}
            className="fixed inset-0 bg-stone-900/60 backdrop-blur-xs"
          />

          {/* Drawer Panel */}
          <div className="fixed inset-y-0 right-0 w-72 bg-white p-6 shadow-2xl flex flex-col justify-between z-10 animate-in slide-in-from-right duration-300">
            <div>
              {/* Header */}
              <div className="flex items-center justify-between pb-5 border-b border-stone-100">
                <AkubeLogo variant="on-light" size="sm" href="/" />
                <button
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="rounded-full p-2 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
                >
                  <X weight="bold" className="h-5 w-5" />
                </button>
              </div>

              {/* Navigation Links */}
              <nav className="mt-6 space-y-2">
                {navLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex items-center justify-between rounded-xl px-4 py-3 text-sm font-bold text-stone-800 hover:bg-brand-50 hover:text-brand-700 transition-colors"
                  >
                    <span>{link.label}</span>
                    <ArrowRight weight="bold" className="h-4 w-4 text-stone-400" />
                  </Link>
                ))}
                {!isAdmin && (
                <Link
                  href="/dashboard/sell"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center justify-between rounded-xl px-4 py-3 text-sm font-bold text-brand-700 bg-brand-50 hover:bg-brand-100 transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <Tag weight="bold" className="h-4 w-4" />
                    <span>Sell an Item</span>
                  </span>
                  <ArrowRight weight="bold" className="h-4 w-4" />
                </Link>
                )}
              </nav>
            </div>

            {/* Bottom Actions in Drawer */}
            <div className="pt-6 border-t border-stone-100 space-y-3">
              {role === "guest" || !user ? (
                <Link
                  href="/login"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-stone-900 py-3 text-xs font-bold text-white hover:bg-brand-700 transition-colors shadow-sm"
                >
                  <SignIn weight="bold" className="h-4 w-4" />
                  <span>Sign In</span>
                </Link>
              ) : (
                <Link
                  href={homeHref}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-brand-700 py-3 text-xs font-bold text-white shadow-sm"
                >
                  <SquaresFour weight="bold" className="h-4 w-4" />
                  <span>{isAdmin ? "Admin Dashboard" : "My Dashboard"}</span>
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default Navbar;
