"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AkubeLogo } from "@/components/ui/AkubeLogo";

export function Footer() {
  const pathname = usePathname();

  // No footer in dashboard, admin or dedicated auth pages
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

  return (
      <footer className="border-t border-stone-800/80 bg-[#1d1d1f] text-stone-300">
        {/* Main Footer Links */}
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 grid grid-cols-1 gap-8 md:grid-cols-4">
          {/* Brand Column */}
          <div className="space-y-3">
            <AkubeLogo variant="on-dark" size="md" href="/" />
            <p className="text-xs text-stone-400 leading-relaxed font-normal">
              Nigeria&apos;s Verified Home for Pre-loved Items.
            </p>
            <p className="text-[11px] text-stone-500 leading-relaxed">
              The safest way to buy and sell authentic fairly used phones, laptops, home goods, and fashion with protected payments and verified profiles.
            </p>
          </div>

          {/* Marketplace */}
          <div>
            <h4 className="text-xs font-medium uppercase tracking-wider text-stone-300">Marketplace</h4>
            <ul className="mt-3 space-y-2 text-xs text-stone-400">
              <li><Link href="/marketplace?cat=electronics" className="hover:text-white transition-colors">Phones &amp; Electronics</Link></li>
              <li><Link href="/marketplace?cat=computers" className="hover:text-white transition-colors">Laptops &amp; MacBooks</Link></li>
              <li><Link href="/marketplace?cat=home" className="hover:text-white transition-colors">Furniture &amp; Home Goods</Link></li>
              <li><Link href="/marketplace?cat=fashion" className="hover:text-white transition-colors">Fashion &amp; Shoes</Link></li>
              <li><Link href="/marketplace" className="hover:text-white transition-colors">All Listings</Link></li>
            </ul>
          </div>

          {/* Company & Legal */}
          <div>
            <h4 className="text-xs font-medium uppercase tracking-wider text-stone-300">Company &amp; Legal</h4>
            <ul className="mt-3 space-y-2 text-xs text-stone-400">
              <li><Link href="/how-it-works" className="hover:text-white transition-colors">How It Works</Link></li>
              <li><Link href="/about" className="hover:text-white transition-colors">About Akube9ja</Link></li>
              <li><Link href="/pricing" className="hover:text-white transition-colors">Transparent Pricing</Link></li>
              <li><Link href="/terms" className="hover:text-white transition-colors">Terms of Service</Link></li>
              <li><Link href="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
            </ul>
          </div>

          {/* Portals */}
          <div>
            <h4 className="text-xs font-medium uppercase tracking-wider text-stone-300">Quick Links</h4>
            <ul className="mt-3 space-y-2 text-xs text-stone-400">
              <li><Link href="/dashboard" className="hover:text-white transition-colors">Member Dashboard</Link></li>
              <li><Link href="/dashboard/sell" className="hover:text-white transition-colors">Sell an Item</Link></li>
              <li><Link href="/login" className="hover:text-white transition-colors">Account Sign In</Link></li>
              <li><Link href="/signup" className="hover:text-white transition-colors">Create Account</Link></li>
            </ul>
          </div>
        </div>

          <div className="border-t border-stone-800/80 py-6 px-4 text-center text-xs text-stone-500 font-normal">
            &copy; {new Date().getFullYear()} Akube9ja Marketplace Limited. Nigeria&apos;s Verified Home for Pre-loved Items. All rights reserved.
          </div>
      </footer>
      );
}

      export default Footer;
