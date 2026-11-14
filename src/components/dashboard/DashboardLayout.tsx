"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  TrendUp,
  Package,
  Lock,
  ShieldCheck,
  BookOpen,
  Warning,
  Gear,
  SignOut,
  Bell,
  MagnifyingGlass,
  Stack,
  ArrowRight,
  List,
  X,
  CreditCard,
  SquaresFour,
  Tag,
  ShoppingBag,
  Wallet,
  User,
  Shield,
  ArrowUpRight,
  Key,
  CaretDown,
  Storefront
} from "@phosphor-icons/react";
import { NairaIcon } from "@/components/ui/NairaIcon";
import { AkubeLogo } from "@/components/ui/AkubeLogo";
import { useAuth } from "@/context/AuthContext";

interface DashboardLayoutProps {
  children: React.ReactNode;
  title: string;
  subtitle: string;
  isAdmin?: boolean;
  showRightRail?: boolean;
}

export function DashboardLayout({
  children,
  title,
  subtitle,
  isAdmin = false,
  showRightRail = true,
}: DashboardLayoutProps) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isAccountDropdownOpen, setIsAccountDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsAccountDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Admin Navigation Items (> 5 items, keeps side menu on mobile)
  const adminNav = [
    { label: "Executive Overview", href: "/admin", icon: TrendUp },
    { label: "Live Escrow Orders", href: "/admin?tab=overview", icon: Lock },
    { label: "NIN Verification Queue", href: "/admin?tab=compliance", icon: ShieldCheck },
    { label: "Double-Entry Ledger", href: "/admin?tab=ledger", icon: BookOpen },
    { label: "Dispute Desk", href: "/admin?tab=disputes", icon: Warning },
    { label: "Violations & Bans", href: "/admin?tab=violations", icon: Stack },
  ];

  // User Navigation Items (Home, Marketplace, Listings, Offers, Wallet)
  const userNav = [
    { label: "Dashboard Hub", href: "/dashboard", icon: SquaresFour },
    { label: "Marketplace", href: "/marketplace", icon: Storefront },
    { label: "Listings", href: "/dashboard/sell", icon: Tag },
    { label: "Offers", href: "/dashboard/buy", icon: ShoppingBag },
    { label: "Wallet", href: "/dashboard/wallet", icon: Wallet },
  ];

  const navItems = isAdmin ? adminNav : userNav;

  // Mobile Bottom Pill Items (5 items: Home, Market, Sell, Offers, Wallet)
  const mobilePillItems: Array<{
    label: string;
    href?: string;
    action?: () => void;
    icon: any;
  }> = [
    { label: "Home", href: "/dashboard", icon: SquaresFour },
    { label: "Market", href: "/marketplace", icon: Storefront },
    { label: "Sell", href: "/dashboard/sell", icon: Tag },
    { label: "Offers", href: "/dashboard/buy", icon: ShoppingBag },
    { label: "Wallet", href: "/dashboard/wallet", icon: Wallet },
  ];

  return (
    <div className="min-h-screen bg-[#f5f5f7] flex flex-col text-stone-900 pb-20 lg:pb-0">
      <div className="flex-1 flex mx-auto w-full max-w-[1600px]">
        {/* DESKTOP SIDEBAR: Auto-collapsed icon rail, smoothly expands on hover */}
        {/* On Mobile: If isAdmin, acts as slide-out drawer. If regular user, hidden because of floating 5-icon bottom nav */}
        <aside
          className={`
            ${isAdmin ? (isMobileSidebarOpen ? "fixed inset-y-0 left-0 z-50 w-64 bg-white" : "hidden") : "hidden"}
            lg:flex lg:static lg:flex-col lg:justify-between
            group/sidebar transition-all duration-300 ease-in-out
            w-20 hover:w-64 border-r border-stone-200 bg-white z-40 select-none
          `}
        >
          <div>
            {/* Brand Header */}
            <div className="flex items-center justify-between p-3.5 border-b border-stone-100 h-16">
              <Link href="/dashboard" className="flex items-center gap-2.5 overflow-hidden">
                <img src="/icons/icon-192.png" alt="Akube9ja" className="h-9 w-9 rounded-xl object-contain shrink-0 shadow-xs" />
                <div className="opacity-0 group-hover/sidebar:opacity-100 transition-opacity duration-200 whitespace-nowrap">
                  <AkubeLogo variant="on-light" size="sm" href="" />
                </div>
              </Link>
              {isAdmin && isMobileSidebarOpen && (
                <button
                  onClick={() => setIsMobileSidebarOpen(false)}
                  className="lg:hidden rounded-lg p-1 text-stone-400 hover:text-stone-700"
                >
                  <X className="h-5 w-5" />
                </button>
              )}
            </div>

            {/* Navigation links */}
            <nav className="p-3 space-y-1.5">
              <div className="px-3 py-1 text-[9px] font-bold uppercase tracking-wider text-stone-400 opacity-0 group-hover/sidebar:opacity-100 transition-opacity duration-200 whitespace-nowrap">
                Navigation
              </div>
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href.split("?")[0];
                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    onClick={() => setIsMobileSidebarOpen(false)}
                    className={`flex items-center gap-3.5 rounded-xl px-3 py-2.5 text-xs font-bold transition-all ${isActive
                      ? "bg-brand-50 text-brand-800 font-black shadow-xs"
                      : "text-stone-600 hover:bg-stone-50 hover:text-stone-900"
                      }`}
                  >
                    <Icon className={`h-5 w-5 shrink-0 ${isActive ? "text-brand-700" : "text-stone-400"}`} />
                    <span className="opacity-0 group-hover/sidebar:opacity-100 transition-opacity duration-200 whitespace-nowrap truncate">
                      {item.label}
                    </span>
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* User profile footer row in sidebar */}
          <div className="p-3 border-t border-stone-100 bg-stone-50/60">
            <div className="flex items-center justify-between">
              <Link
                href="/dashboard/settings/profile"
                className="flex items-center gap-2.5 min-w-0 text-left hover:opacity-80 transition-opacity"
              >
                <div className="relative h-9 w-9 rounded-full overflow-hidden bg-brand-100 text-brand-800 font-bold text-xs flex items-center justify-center shrink-0 border border-brand-200">
                  {user?.avatar ? (
                    <img src={user.avatar} alt="" className="h-full w-full object-cover" />
                  ) : (
                    user?.name?.charAt(0) || "U"
                  )}
                </div>
                <div className="min-w-0 opacity-0 group-hover/sidebar:opacity-100 transition-opacity duration-200 whitespace-nowrap">
                  <div className="text-xs font-semibold text-stone-900 truncate">
                    {user?.name || "Member"}
                  </div>
                  <div className="text-[10px] text-stone-400 truncate">
                    Settings &amp; Profile
                  </div>
                </div>
              </Link>
              <button
                onClick={logout}
                title="Sign out"
                className="opacity-0 group-hover/sidebar:opacity-100 transition-opacity duration-200 rounded-lg p-1.5 text-stone-400 hover:bg-stone-200 hover:text-stone-700"
              >
                <SignOut weight="bold" className="h-4 w-4" />
              </button>
            </div>
          </div>
        </aside>

        {/* MAIN OPERATIONS CANVAS */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Top Bar Header */}
          {/* Top Bar Header: Apple Frosted Glass Header */}
          {/* Mobile view requirement: ONLY logo, account icon and notification icon! */}
          <header className="sticky top-0 z-30 border-b border-[#e0e0e0]/70 bg-white/80 backdrop-blur-xl px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {/* For admin on mobile, render drawer trigger; for normal user, NO hamburger menu */}
              {isAdmin && (
                <button
                  onClick={() => setIsMobileSidebarOpen(true)}
                  className="lg:hidden rounded-lg p-1.5 text-stone-600 hover:bg-stone-100"
                >
                  <List weight="bold" className="h-5 w-5" />
                </button>
              )}

              {/* Mobile-only logo */}
              <div className="lg:hidden flex items-center">
                <AkubeLogo variant="on-light" size="sm" href="/dashboard" />
              </div>

              {/* Desktop Titles: Apple SF Pro Display typography */}
              <div className="hidden lg:block">
                <h1 className="text-xl font-semibold tracking-tight text-stone-900">
                  {title}
                </h1>
                <p className="text-xs text-stone-500 mt-0.5 font-normal">
                  {subtitle}
                </p>
              </div>
            </div>

            {/* Right Header items: Notification Bell & Account Avatar */}
            <div className="flex items-center gap-2.5 sm:gap-3">
              <div className="relative hidden md:block w-56 lg:w-64">
                <MagnifyingGlass className="absolute left-3.5 top-2.5 h-3.5 w-3.5 text-stone-400" />
                <input
                  type="text"
                  placeholder="Search orders, listings..."
                  className="w-full rounded-full border border-stone-200 bg-white/90 py-1.5 pl-9 pr-3 text-xs text-stone-900 focus:border-brand-500 focus:outline-none transition-all"
                />
              </div>

              {/* Notification Bell: Circular chip */}
              <button
                className="relative rounded-full border border-stone-200/80 bg-white p-2 text-stone-600 hover:bg-stone-50 active:scale-[0.96] transition-all"
                title="Notifications"
              >
                <Bell className="h-4 w-4" />
                <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-brand-500" />
              </button>

              {/* Marketplace Link on Desktop: Apple Pill */}
              <Link
                href="/marketplace"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-brand-500 hover:bg-brand-600 px-4 py-1.5 text-xs font-medium text-white shadow-xs active:scale-[0.96] transition-all"
              >
                <span>Marketplace</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>

              {/* Account Profile Trigger & Dropdown Menu */}
              <div className="relative" ref={dropdownRef}>
                <button
                  onClick={() => setIsAccountDropdownOpen(!isAccountDropdownOpen)}
                  className="flex items-center gap-1.5 rounded-xl p-1 hover:bg-stone-100 transition-colors focus:outline-none"
                  title="Account Menu"
                >
                  <div className="relative h-8 w-8 rounded-full overflow-hidden bg-brand-100 text-brand-800 font-bold text-xs flex items-center justify-center border border-brand-200 shrink-0">
                    {user?.avatar ? (
                      <img src={user.avatar} alt="Avatar" className="h-full w-full object-cover" />
                    ) : (
                      user?.name?.charAt(0) || "U"
                    )}
                  </div>
                  <CaretDown weight="bold" className="h-3.5 w-3.5 text-stone-400 hidden sm:block" />
                </button>

                {/* Account Menu Dropdown */}
                {isAccountDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-64 rounded-2xl border border-stone-200 bg-white py-2 shadow-xl z-50 animate-in fade-in slide-in-from-top-2">
                    {/* User Identity Info */}
                    <div className="px-4 py-2.5 border-b border-stone-100">
                      <div className="text-xs font-black text-stone-900 truncate">
                        {user?.name || "Member Account"}
                      </div>
                      <div className="text-[11px] text-stone-400 truncate">
                        {user?.email || "user@akube9ja.com"}
                      </div>
                      <span className="inline-block mt-1.5 rounded-md bg-brand-50 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-brand-800 border border-brand-200">
                        {user?.role?.replace("_", " ") || "Member"}
                      </span>
                    </div>

                    {/* Navigation Items */}
                    <div className="py-1">
                      <Link
                        href="/dashboard/settings/profile"
                        onClick={() => setIsAccountDropdownOpen(false)}
                        className="w-full flex items-center gap-3 px-4 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50 hover:text-brand-800 transition-colors text-left"
                      >
                        <User weight="bold" className="h-4 w-4 text-stone-400" />
                        <span>Account Management</span>
                      </Link>

                      <Link
                        href="/dashboard/settings/security"
                        onClick={() => setIsAccountDropdownOpen(false)}
                        className="w-full flex items-center gap-3 px-4 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50 hover:text-brand-800 transition-colors text-left"
                      >
                        <Key weight="bold" className="h-4 w-4 text-stone-400" />
                        <span>Security &amp; PIN</span>
                      </Link>

                      <Link
                        href="/dashboard/settings/notifications"
                        onClick={() => setIsAccountDropdownOpen(false)}
                        className="w-full flex items-center gap-3 px-4 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50 hover:text-brand-800 transition-colors text-left"
                      >
                        <Bell weight="bold" className="h-4 w-4 text-stone-400" />
                        <span>Notifications &amp; Alerts</span>
                      </Link>
                    </div>

                    {/* Sign Out */}
                    <div className="pt-1 border-t border-stone-100">
                      <button
                        onClick={() => {
                          setIsAccountDropdownOpen(false);
                          logout();
                        }}
                        className="w-full flex items-center gap-3 px-4 py-2 text-xs font-bold text-red-600 hover:bg-red-50 transition-colors text-left"
                      >
                        <SignOut weight="bold" className="h-4 w-4 text-red-500" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </header>

          {/* Operational Body: Main Canvas + Optional Right Rail */}
          <div className="flex-1 p-4 sm:p-6 lg:p-8">
            {showRightRail ? (
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 lg:gap-8">
                {/* Center Canvas */}
                <div className="xl:col-span-8 space-y-6">
                  {children}
                </div>

                {/* Right Rail (Figma Free Admin Dashboard UI Kit insights) */}
                <div className="xl:col-span-4 space-y-6">
                  {/* Monthly Escrow / Settlement Card */}
                  <div className="rounded-[18px] border border-[#e0e0e0] bg-white p-5 shadow-xs space-y-3">
                    <div className="flex items-center justify-between text-xs text-stone-500 font-semibold uppercase tracking-wider">
                      <span>{isAdmin ? "Settlement Reserve Balance" : "Escrow Protection Protocol"}</span>
                      {isAdmin ? <NairaIcon className="h-4 w-4 text-brand-700" /> : <ShieldCheck className="h-4 w-4 text-brand-700" />}
                    </div>

                    <div>
                      <div className="text-xl font-semibold text-[#1d1d1f]">
                        {isAdmin ? "₦18,450,000" : "100% Protected Escrow"}
                      </div>
                      <p className="text-[11px] text-stone-500 mt-1 leading-relaxed">
                        {isAdmin
                          ? "Total funds locked in protected settlement accounts"
                          : "Funds are held securely in CBN-regulated escrow until you physically inspect the item and exchange the 6-digit OTP."}
                      </p>
                    </div>

                    <div className="pt-1">
                      <Link
                        href={isAdmin ? "/admin?tab=ledger" : "/how-it-works"}
                        className="w-full flex items-center justify-center gap-2 rounded-full bg-[#1d1d1f] py-2 text-xs font-medium text-white hover:bg-black active:scale-[0.95] transition-all"
                      >
                        <span>{isAdmin ? "View Ledger Audit" : "Read Protocol Details"}</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>

                  {/* Top Categories */}
                  <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-xs space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500">
                        Top Categories
                      </h3>
                      <span className="text-[10px] font-bold text-brand-700">30-Day Volume</span>
                    </div>

                    <div className="space-y-3">
                      {[
                        { name: "Laptops & MacBooks", share: "45%", count: "142 trades", color: "bg-brand-700" },
                        { name: "Phones & Tablets", share: "30%", count: "98 trades", color: "bg-brand-500" },
                        { name: "Gaming & Consoles", share: "15%", count: "48 trades", color: "bg-terracotta" },
                        { name: "Home & Furniture", share: "10%", count: "29 trades", color: "bg-stone-800" },
                      ].map((cat) => (
                        <div key={cat.name} className="space-y-1.5">
                          <div className="flex justify-between text-xs font-bold text-stone-800">
                            <span>{cat.name}</span>
                            <span>{cat.share}</span>
                          </div>
                          <div className="h-2 w-full rounded-full bg-stone-100 overflow-hidden">
                            <div className={`h-full ${cat.color}`} style={{ width: cat.share }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Weekly Trade Volume Activity Chart */}
                  <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-xs space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500">
                        Weekly Physical Meetups
                      </h3>
                      <span className="text-[10px] font-bold text-stone-400">Mon - Sun</span>
                    </div>

                    <div className="flex items-end justify-between h-32 pt-4 px-2 border-b border-stone-100">
                      {[
                        { day: "Mon", height: "45%" },
                        { day: "Tue", height: "65%" },
                        { day: "Wed", height: "85%" },
                        { day: "Thu", height: "55%" },
                        { day: "Fri", height: "95%", active: true },
                        { day: "Sat", height: "75%" },
                        { day: "Sun", height: "40%" },
                      ].map((bar) => (
                        <div key={bar.day} className="flex flex-col items-center gap-2">
                          <div
                            className={`w-6 rounded-t-lg transition-all ${bar.active ? "bg-brand-700 shadow-xs" : "bg-stone-200"
                              }`}
                            style={{ height: bar.height }}
                          />
                          <span className={`text-[10px] font-semibold ${bar.active ? "font-bold text-brand-800" : "text-stone-400"}`}>
                            {bar.day}
                          </span>
                        </div>
                      ))}
                    </div>
                    <p className="text-[11px] text-stone-500 text-center">
                      Peak physical collections occur on <strong>Friday &amp; Saturday</strong>.
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div>{children}</div>
            )}
          </div>
        </div>
      </div>

      {/* MOBILE FLOATING 5-ICON BOTTOM NAVBAR (FOR REGULAR USER ONLY) */}
      {!isAdmin && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 lg:hidden">
          <nav className="bg-stone-900/95 backdrop-blur-xl border border-stone-800 rounded-full px-5 py-2.5 shadow-2xl flex items-center gap-5 sm:gap-6">
            {mobilePillItems.map((item) => {
              const Icon = item.icon;
              const isActive = item.href ? pathname === item.href : false;

              if (item.action) {
                return (
                  <button
                    key={item.label}
                    onClick={item.action}
                    className="flex flex-col items-center group focus:outline-none"
                    title={item.label}
                  >
                    <div className="p-1.5 rounded-full text-stone-400 hover:text-white transition-colors">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="text-[9px] font-bold text-stone-400 leading-none">
                      {item.label}
                    </span>
                  </button>
                );
              }

              return (
                <Link
                  key={item.label}
                  href={item.href!}
                  className="flex flex-col items-center focus:outline-none"
                  title={item.label}
                >
                  <div
                    className={`p-1.5 rounded-full transition-all duration-200 ${isActive
                      ? "text-brand-300 bg-brand-950/90 border border-brand-500/50 scale-125 -translate-y-1 shadow-md shadow-brand-900/50"
                      : "text-stone-400 hover:text-white scale-100"
                      }`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <span
                    className={`text-[9px] font-bold mt-0.5 leading-none transition-colors ${isActive ? "text-brand-400 font-black" : "text-stone-400"
                      }`}
                  >
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </nav>
        </div>
      )}
    </div>
  );
}
