"use client";

import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import gsap from "gsap";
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
  Storefront,
  ChatCircleDots,
  CheckCircle
} from "@phosphor-icons/react";
import { NairaIcon } from "@/components/ui/NairaIcon";
import { AkubeLogo } from "@/components/ui/AkubeLogo";
import { InitialsAvatar } from "@/components/ui/InitialsAvatar";
import { RequiredProfilePicture } from "@/components/ui/RequiredProfilePicture";
import { PhoneVerificationModal } from "@/components/auth/PhoneVerificationModal";
import { NINVerificationModal } from "@/components/auth/NINVerificationModal";
import { PushNotificationPrompt } from "@/components/pwa/PushNotificationPrompt";
import { useAuth } from "@/context/AuthContext";
import { getLiveNotifications, markLiveNotificationAsRead, markAllLiveNotificationsAsRead } from "@/lib/supabase/data";
import { playNotificationSound } from "@/lib/sound";
import { Notification } from "@/lib/types";
import { PageTransition } from "@/components/ui/PageTransition";

interface DashboardLayoutProps {
  children: React.ReactNode;
  title: string;
  subtitle: string;
  isAdmin?: boolean;
  showRightRail?: boolean;
}

// Persist last active nav indices across page mounts so indicators
// physically shift from the previous item to the newly selected item.
let lastMobileNavIndex: number | null = null;
let lastSidebarNavIndex: number | null = null;

export function DashboardLayout({
  children,
  title,
  subtitle,
  isAdmin = false,
  showRightRail = true,
}: DashboardLayoutProps) {
  const pathname = usePathname();
  const { user, logout, isPhoneVerified, isNinVerified, isProfileSynced } = useAuth();
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);
  const [isAccountDropdownOpen, setIsAccountDropdownOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [showAvatarPopup, setShowAvatarPopup] = useState<boolean | null>(null);
  const [showPhoneVerifyPopup, setShowPhoneVerifyPopup] = useState<boolean | null>(null);
  const [showNinVerifyPopup, setShowNinVerifyPopup] = useState<boolean | null>(null);
  const [showPushPrompt, setShowPushPrompt] = useState<boolean | null>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [categoryStats, setCategoryStats] = useState<{ name: string; share: string; count: string; color: string }[]>([]);
  const [activeEscrowNaira, setActiveEscrowNaira] = useState<number>(0);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const prevNotifCountRef = useRef<number>(0);
  const mobileNavRef = useRef<HTMLElement>(null);
  const mobileIndicatorRef = useRef<HTMLDivElement>(null);
  const mobileSlotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const mobileIconRefs = useRef<(HTMLDivElement | null)[]>([]);
  const sidebarNavRef = useRef<HTMLElement>(null);
  const sidebarIndicatorRef = useRef<HTMLDivElement>(null);
  const sidebarItemRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const notifPanelRef = useRef<HTMLDivElement>(null);
  const accountPanelRef = useRef<HTMLDivElement>(null);

  // Close dropdowns when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsAccountDropdownOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setIsNotificationsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Poll live in-app notifications
  useEffect(() => {
    async function fetchNotifs() {
      try {
        const live = await getLiveNotifications(user?.id || "");
        if (live && Array.isArray(live)) {
          if (live.length > prevNotifCountRef.current && prevNotifCountRef.current > 0) {
            playNotificationSound();
          }
          prevNotifCountRef.current = live.length;
          setNotifications(live.slice(0, 10));
          setUnreadCount(live.filter((n) => !n.read).length);
        }
      } catch (e) {
        // silent
      }
    }
    fetchNotifs();
    const interval = setInterval(fetchNotifs, 4000);
    return () => clearInterval(interval);
  }, [user?.id]);

  // Fetch real category stats from /api/stats
  useEffect(() => {
    async function fetchCategoryStats() {
      try {
        const res = await fetch("/api/stats");
        if (res.ok) {
          const data = await res.json();
          const s = data.stats ?? {};
          const counts = s.categoryCounts ?? {};
          const categories = [
            { name: "Laptops & MacBooks", key: "computers", color: "bg-brand-700" },
            { name: "Phones & Tablets", key: "electronics", color: "bg-brand-500" },
            { name: "Gaming & Consoles", key: "gaming", color: "bg-terracotta" },
            { name: "Home & Furniture", key: "home", color: "bg-stone-800" },
          ];
          const total = Object.values(counts).reduce((sum: number, v: any) => sum + Number(v || 0), 0);
          setCategoryStats(
            categories
              .map((c) => {
                const count = Number(counts[c.key] || 0);
                const share = total > 0 ? Math.round((count / total) * 100) : 0;
                return { ...c, share: `${share}%`, count: `${count} trades` };
              })
              .filter((c) => Number(c.count.replace(" trades", "")) > 0)
          );
        }
      } catch {
        // silent
      }
    }
    fetchCategoryStats();
  }, []);

  // Fetch live escrow data for admin settlement card
  useEffect(() => {
    async function fetchEscrow() {
      try {
        const res = await fetch("/api/stats");
        if (res.ok) {
          const data = await res.json();
          const s = data.stats ?? {};
          setActiveEscrowNaira(s.activeEscrowNaira || 0);
        }
      } catch {
        // silent
      }
    }
    fetchEscrow();
  }, []);

  // Mark a single notification as read
  const handleMarkAsRead = async (notificationId: string) => {
    try {
      await markLiveNotificationAsRead(notificationId, user?.id || "");
      setNotifications((prev) =>
        prev.map((n) => (n.id === notificationId ? { ...n, read: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (e) {
      // silent
    }
  };

  // Mark all notifications as read
  const handleMarkAllAsRead = async () => {
    try {
      await markAllLiveNotificationsAsRead(user?.id || "");
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch (e) {
      // silent
    }
  };

  // Admins do not trade, so they need no photo, phone or NIN check
  const isExemptFromVerification = user?.role === "admin";

  // Show required profile picture popup when user has no avatar
  useEffect(() => {
    setShowAvatarPopup(Boolean(user && !isExemptFromVerification && !user.avatar));
  }, [user, isExemptFromVerification]);

  // Show phone verification popup only after live DB sync confirms phone is not verified
  useEffect(() => {
    if (!isProfileSynced) return;
    setShowPhoneVerifyPopup(Boolean(user && !isExemptFromVerification && !isPhoneVerified));
  }, [user, isExemptFromVerification, isPhoneVerified, isProfileSynced]);

  // Show NIN verification popup only after live DB sync confirms NIN is not verified
  useEffect(() => {
    if (!isProfileSynced) return;
    setShowNinVerifyPopup(Boolean(user && !isExemptFromVerification && !isNinVerified));
  }, [user, isExemptFromVerification, isNinVerified, isProfileSynced]);

  // Show push notification prompt for authenticated users without subscription
  useEffect(() => {
    if (user?.id && typeof window !== "undefined") {
      // Check if already subscribed via localStorage flag
      const subscribed = localStorage.getItem(`akube9ja_push_${user.id}`);
      setShowPushPrompt(!subscribed);
    } else {
      setShowPushPrompt(false);
    }
  }, [user]);

  // Admin Navigation Items (> 5 items, keeps side menu on mobile)
  const adminNav = [
    { label: "Executive Overview", href: "/admin", icon: TrendUp },
    { label: "NIN Verification Queue", href: "/admin?tab=compliance", icon: ShieldCheck },
    { label: "Double-Entry Ledger", href: "/admin?tab=ledger", icon: BookOpen },
    { label: "Dispute Desk", href: "/admin?tab=disputes", icon: Warning },
    { label: "Analytics & Trends", href: "/admin?tab=analytics", icon: TrendUp },
    { label: "Users", href: "/admin?tab=users", icon: Stack },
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

  const activeMobileIndex = mobilePillItems.findIndex(
    (item) => item.href && pathname === item.href
  );

  // Fluid physical shift animation for the active mobile navbar orb & icons
  useEffect(() => {
    if (isAdmin || !mounted) return;
    const navEl = mobileNavRef.current;
    const indicatorEl = mobileIndicatorRef.current;
    if (!navEl || !indicatorEl) return;

    const getIndicatorCoords = (index: number) => {
      const slotEl = mobileSlotRefs.current[index];
      if (!slotEl) return null;
      const navRect = navEl.getBoundingClientRect();
      const slotRect = slotEl.getBoundingClientRect();
      const orbSize = 40;
      const x = slotRect.left - navRect.left + slotRect.width / 2 - orbSize / 2;
      const y = slotRect.top - navRect.top + slotRect.height / 2 - orbSize / 2 - 4;
      return { x, y };
    };

    if (activeMobileIndex === -1) {
      gsap.set(indicatorEl, { opacity: 0 });
      mobileIconRefs.current.forEach((iconEl) => {
        if (iconEl) gsap.set(iconEl, { scale: 1, y: 0 });
      });
      return;
    }

    const toCoords = getIndicatorCoords(activeMobileIndex);
    if (!toCoords) return;

    const fromIndex =
      lastMobileNavIndex !== null &&
      lastMobileNavIndex !== activeMobileIndex &&
      lastMobileNavIndex >= 0
        ? lastMobileNavIndex
        : null;

    const fromCoords = fromIndex !== null ? getIndicatorCoords(fromIndex) : null;

    const ctx = gsap.context(() => {
      if (fromCoords && fromIndex !== null) {
        const distance = Math.abs(toCoords.x - fromCoords.x);
        const midX = (fromCoords.x + toCoords.x) / 2;
        const stretchX = Math.min(1.35, 1 + distance / 320);

        // Physical sliding & subtle mid-flight stretch of the active orb
        gsap
          .timeline()
          .set(indicatorEl, {
            x: fromCoords.x,
            y: fromCoords.y,
            scaleX: 1,
            scaleY: 1,
            opacity: 1,
          })
          .to(indicatorEl, {
            x: midX,
            y: toCoords.y - 2,
            scaleX: stretchX,
            scaleY: 0.88,
            duration: 0.16,
            ease: "power2.in",
          })
          .to(indicatorEl, {
            x: toCoords.x,
            y: toCoords.y,
            scaleX: 1,
            scaleY: 1,
            duration: 0.32,
            ease: "back.out(1.6)",
          });

        // Shrink & settle previous icon while lifting & enlarging newly selected icon
        const prevIconEl = mobileIconRefs.current[fromIndex];
        const nextIconEl = mobileIconRefs.current[activeMobileIndex];
        if (prevIconEl) {
          gsap.fromTo(
            prevIconEl,
            { scale: 1.25, y: -4 },
            { scale: 1, y: 0, duration: 0.28, ease: "power2.out" }
          );
        }
        if (nextIconEl) {
          gsap.fromTo(
            nextIconEl,
            { scale: 1, y: 0 },
            { scale: 1.25, y: -4, duration: 0.38, delay: 0.08, ease: "back.out(1.7)" }
          );
        }
      } else {
        gsap.set(indicatorEl, {
          x: toCoords.x,
          y: toCoords.y,
          scaleX: 1,
          scaleY: 1,
          opacity: 1,
        });
        mobileIconRefs.current.forEach((iconEl, idx) => {
          if (!iconEl) return;
          if (idx === activeMobileIndex) {
            gsap.set(iconEl, { scale: 1.25, y: -4 });
          } else {
            gsap.set(iconEl, { scale: 1, y: 0 });
          }
        });
      }
    }, navEl);

    lastMobileNavIndex = activeMobileIndex;

    const handleResize = () => {
      const updated = getIndicatorCoords(activeMobileIndex);
      if (updated && mobileIndicatorRef.current) {
        gsap.set(mobileIndicatorRef.current, { x: updated.x, y: updated.y });
      }
    };
    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
      ctx.revert();
    };
  }, [activeMobileIndex, isAdmin, mounted]);

  const activeSidebarIndex = navItems.findIndex(
    (item) => pathname === item.href.split("?")[0]
  );

  // Fluid vertical sliding indicator for Desktop Sidebar rail
  useEffect(() => {
    const navEl = sidebarNavRef.current;
    const indicatorEl = sidebarIndicatorRef.current;
    if (!navEl || !indicatorEl) return;

    const getRowBox = (index: number) => {
      const rowEl = sidebarItemRefs.current[index];
      if (!rowEl) return null;
      return {
        y: rowEl.offsetTop,
        height: rowEl.offsetHeight,
      };
    };

    if (activeSidebarIndex === -1) {
      gsap.set(indicatorEl, { opacity: 0 });
      return;
    }

    const toBox = getRowBox(activeSidebarIndex);
    if (!toBox) return;

    const fromIndex =
      lastSidebarNavIndex !== null &&
      lastSidebarNavIndex !== activeSidebarIndex &&
      lastSidebarNavIndex >= 0
        ? lastSidebarNavIndex
        : null;
    const fromBox = fromIndex !== null ? getRowBox(fromIndex) : null;

    const ctx = gsap.context(() => {
      if (fromBox) {
        gsap.fromTo(
          indicatorEl,
          { y: fromBox.y, height: fromBox.height, opacity: 1 },
          { y: toBox.y, height: toBox.height, duration: 0.38, ease: "back.out(1.4)" }
        );
      } else {
        gsap.set(indicatorEl, { y: toBox.y, height: toBox.height, opacity: 1 });
      }
    }, navEl);

    lastSidebarNavIndex = activeSidebarIndex;
    return () => ctx.revert();
  }, [activeSidebarIndex]);

  // Origin-aware spring reveal for Notification & Account dropdown panels
  useEffect(() => {
    if (isNotificationsOpen && notifPanelRef.current) {
      gsap.fromTo(
        notifPanelRef.current,
        { opacity: 0, scale: 0.94, y: -6, transformOrigin: "top right" },
        { opacity: 1, scale: 1, y: 0, duration: 0.24, ease: "back.out(1.5)" }
      );
    }
  }, [isNotificationsOpen]);

  useEffect(() => {
    if (isAccountDropdownOpen && accountPanelRef.current) {
      gsap.fromTo(
        accountPanelRef.current,
        { opacity: 0, scale: 0.94, y: -6, transformOrigin: "top right" },
        { opacity: 1, scale: 1, y: 0, duration: 0.22, ease: "back.out(1.5)" }
      );
    }
  }, [isAccountDropdownOpen]);

  return (
    <div className="min-h-screen bg-[#f5f5f7] flex flex-col text-stone-900 pb-24 sm:pb-28 lg:pb-0">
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
              <Link href={isAdmin ? "/admin" : "/dashboard"} className="flex items-center gap-2.5 overflow-hidden">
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
            <nav ref={sidebarNavRef} className="relative p-3 space-y-1.5">
              <div className="px-3 py-1 text-[9px] font-bold uppercase tracking-wider text-stone-400 opacity-0 group-hover/sidebar:opacity-100 transition-opacity duration-200 whitespace-nowrap">
                Navigation
              </div>
              {/* Sliding vertical active pill */}
              <div
                ref={sidebarIndicatorRef}
                aria-hidden="true"
                className="pointer-events-none absolute left-3 right-3 top-0 rounded-xl bg-brand-50 shadow-xs opacity-0 z-0"
              />
              {navItems.map((item, idx) => {
                const Icon = item.icon;
                const isActive = idx === activeSidebarIndex;
                return (
                  <Link
                    key={item.label}
                    ref={(el) => {
                      sidebarItemRefs.current[idx] = el;
                    }}
                    href={item.href}
                    onClick={() => {
                      setIsMobileSidebarOpen(false);
                      if (activeSidebarIndex !== -1) {
                        lastSidebarNavIndex = activeSidebarIndex;
                      }
                    }}
                    className={`relative z-10 flex items-center gap-3.5 rounded-xl px-3 py-2.5 text-xs font-bold transition-colors ${isActive
                      ? "text-brand-800 font-black"
                      : "text-stone-600 hover:bg-stone-50/80 hover:text-stone-900"
                      }`}
                  >
                    <Icon className={`h-5 w-5 shrink-0 transition-transform duration-200 ${isActive ? "text-brand-700 scale-105" : "text-stone-400"}`} />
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
                href={isAdmin ? "/admin/settings" : "/dashboard/settings/profile"}
                className="flex items-center gap-2.5 min-w-0 text-left hover:opacity-80 transition-opacity"
              >
                <div className="relative h-9 w-9 rounded-full overflow-hidden bg-brand-100 text-brand-800 font-bold text-xs flex items-center justify-center shrink-0 border border-brand-200">
                  {user?.avatar ? (
                    <img src={user.avatar} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <InitialsAvatar name={user?.name || "User"} size="md" className="h-9 w-9 text-[10px]" />
                  )}
                </div>
                <div className="min-w-0 opacity-0 group-hover/sidebar:opacity-100 transition-opacity duration-200 whitespace-nowrap">
                  <div className="text-xs font-semibold text-stone-900 truncate">
                    {user?.name || "Member"}
                  </div>
                  <div className="text-[10px] text-stone-400 truncate">
                    {isAdmin ? "Settings" : "Settings & Profile"}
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
                <AkubeLogo variant="on-light" size="sm" href={isAdmin ? "/admin" : "/dashboard"} />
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

              {/* Notification Bell: Interactive Flyout & Live Badging */}
              <div className="relative" ref={notifRef}>
                <button
                  onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
                  className="relative rounded-full border border-stone-200/80 bg-white p-2 text-stone-600 hover:bg-stone-50 active:scale-[0.96] transition-all"
                  title="Notifications"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-600 px-1 text-[9px] font-bold text-white shadow-xs animate-in zoom-in-75">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {/* Notifications Dropdown Panel */}
                {isNotificationsOpen && (
                  <div ref={notifPanelRef} className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-stone-200 bg-white shadow-xl z-50 overflow-hidden">
                    <div className="flex items-center justify-between border-b border-stone-100 px-4 py-3 bg-[#fafafc]">
                      <div className="flex items-center gap-2">
                        <Bell weight="bold" className="h-4 w-4 text-brand-600" />
                        <span className="text-xs font-semibold text-stone-900">Live Transaction Alerts</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-medium text-stone-400 bg-stone-100 px-2 py-0.5 rounded-full">
                          {unreadCount} Unread
                        </span>
                        {unreadCount > 0 && (
                          <button
                            onClick={handleMarkAllAsRead}
                            className="text-[10px] font-medium text-brand-600 hover:text-brand-700 underline hover:underline"
                          >
                            Mark all as read
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="max-h-80 overflow-y-auto divide-y divide-stone-100">
                      {notifications.length === 0 ? (
                        <div className="p-6 text-center text-xs text-stone-400">
                          No recent transaction alerts.
                        </div>
                      ) : (
                        notifications.map((n) => {
                          const isUnread = !n.read;
                          return (
                            <Link
                              key={n.id}
                              href="/dashboard/buy"
                              onClick={(e) => {
                                e.preventDefault();
                                setIsNotificationsOpen(false);
                                if (isUnread) handleMarkAsRead(n.id);
                              }}
                              className="flex items-start gap-3 p-3.5 hover:bg-stone-50/80 transition-colors block text-left"
                            >
                              <div className="h-10 w-10 rounded-xl overflow-hidden bg-stone-100 border border-stone-200 shrink-0 flex items-center justify-center">
                                {n.type === "higher_bid" || n.type === "item_sold" || n.type === "offer_made" ? (
                                  <Tag className="h-5 w-5 text-brand-600" />
                                ) : n.type === "transaction_completed" || n.type === "escrow_funded" || n.type === "in_collection" ? (
                                  <Lock className="h-5 w-5 text-emerald-600" />
                                ) : (
                                  <Bell className="h-5 w-5 text-stone-500" />
                                )}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between gap-1">
                                  <span className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full ${
                                    n.type === "item_sold"
                                      ? "bg-rose-50 text-rose-800"
                                      : n.type === "higher_bid"
                                      ? "bg-amber-50 text-amber-900"
                                      : n.type === "transaction_completed"
                                      ? "bg-emerald-50 text-emerald-800"
                                      : n.type === "escrow_funded" || n.type === "in_collection"
                                      ? "bg-blue-50 text-blue-800"
                                      : "bg-[#f5f5f7] text-stone-700 border-[#e0e0e0]"
                                  } border`}>
                                    {n.type.replace("_", " ")}
                                  </span>
                                  <span className="text-[10px] text-stone-400">
                                    {new Date(n.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                                  </span>
                                </div>
                                <div className="text-xs font-semibold text-stone-900 truncate mt-1">
                                  {n.title}
                                </div>
                                <div className="text-[11px] text-stone-500 mt-0.5">
                                  {n.body}
                                </div>
                                {!isUnread && (
                                  <span className="mt-1.5 inline-flex items-center gap-1 text-[10px] text-emerald-600 font-medium">
                                    <CheckCircle className="h-3 w-3" /> Read
                                  </span>
                                )}
                              </div>
                            </Link>
                          );
                        })
                      )}
                    </div>

                    {!isAdmin && (
                    <div className="border-t border-stone-100 p-2 bg-[#fafafc] text-center">
                      <Link
                        href="/dashboard/buy"
                        onClick={() => setIsNotificationsOpen(false)}
                        className="text-[11px] font-medium text-brand-600 hover:text-brand-700"
                      >
                        View all purchases &amp; offers →
                      </Link>
                    </div>
                    )}
                  </div>
                )}
              </div>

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
                      <InitialsAvatar name={user?.name || "User"} size="md" className="h-8 w-8 text-[10px]" />
                    )}
                  </div>
                  <CaretDown weight="bold" className="h-3.5 w-3.5 text-stone-400 hidden sm:block" />
                </button>

                {/* Account Menu Dropdown */}
                {isAccountDropdownOpen && (
                  <div ref={accountPanelRef} className="absolute right-0 mt-2 w-64 rounded-2xl border border-stone-200 bg-white py-2 shadow-xl z-50">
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
                      {!isAdmin && (
                      <Link
                        href="/dashboard/settings/profile"
                        onClick={() => setIsAccountDropdownOpen(false)}
                        className="w-full flex items-center gap-3 px-4 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50 hover:text-brand-800 transition-colors text-left"
                      >
                        <User weight="bold" className="h-4 w-4 text-stone-400" />
                        <span>Account Management</span>
                      </Link>
                      )}

                      <Link
                        href={isAdmin ? "/admin/settings" : "/dashboard/settings/security"}
                        onClick={() => setIsAccountDropdownOpen(false)}
                        className="w-full flex items-center gap-3 px-4 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50 hover:text-brand-800 transition-colors text-left"
                      >
                        <Key weight="bold" className="h-4 w-4 text-stone-400" />
                        <span>{isAdmin ? "Password" : "Security & PIN"}</span>
                      </Link>

                      <Link
                        href={isAdmin ? "/admin/settings#alerts" : "/dashboard/settings/notifications"}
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
                  <PageTransition>
                    {children}
                  </PageTransition>
                </div>

                {/* Right Rail (Figma Free Admin Dashboard UI Kit insights) */}
                <div className="xl:col-span-4 space-y-6">
                  {pathname === "/dashboard" && (
                    <>
                      {/* Monthly Escrow / Settlement Card */}
                      <div className="rounded-[18px] border border-[#e0e0e0] bg-white p-5 shadow-xs space-y-3">
                        <div className="flex items-center justify-between text-xs text-stone-500 font-semibold uppercase tracking-wider">
                          <span>{isAdmin ? "Settlement Reserve Balance" : "Escrow Protection Protocol"}</span>
                          {isAdmin ? <NairaIcon className="h-4 w-4 text-brand-700" /> : <ShieldCheck className="h-4 w-4 text-brand-700" />}
                        </div>

                          <div>
                            <div className="text-xl font-semibold text-[#1d1d1f]">
                              {isAdmin ? `₦${activeEscrowNaira.toLocaleString()}` : "100% Protected Escrow"}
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
                          {categoryStats.length > 0 ? (
                            categoryStats.map((cat) => (
                              <div key={cat.name} className="space-y-1.5">
                                <div className="flex justify-between text-xs font-bold text-stone-800">
                                  <span>{cat.name}</span>
                                  <span>{cat.share}</span>
                                </div>
                                <div className="h-2 w-full rounded-full bg-stone-100 overflow-hidden">
                                  <div className={`h-full ${cat.color}`} style={{ width: cat.share }} />
                                </div>
                                <p className="text-[10px] text-stone-500">{cat.count}</p>
                              </div>
                            ))
                          ) : (
                            <div className="text-center py-4 text-xs text-stone-400">
                              No category data available yet
                            </div>
                          )}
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
                    </>
                  )}
                </div>
              </div>
              ) : (
                <PageTransition>
                  <div>{children}</div>
                </PageTransition>
              )}
          </div>
        </div>
      </div>

      {/* Push Notification Prompt (Dashboard pages) */}
      {showPushPrompt && (
        <PushNotificationPrompt
          isActive={true}
          onClose={() => {
            setShowPushPrompt(false);
            if (user?.id) {
              localStorage.setItem(`akube9ja_push_${user.id}`, "dismissed");
            }
          }}
        />
      )}

      {/* Required Profile Picture Popup (Dashboard pages) */}
      {showAvatarPopup && (
        <RequiredProfilePicture onComplete={() => setShowAvatarPopup(false)} />
      )}

      {/* Phone Verification Popup (shows when phone is not verified) */}
      {showPhoneVerifyPopup && (
        <PhoneVerificationModal
          isOpen={showPhoneVerifyPopup}
          onClose={() => setShowPhoneVerifyPopup(false)}
          phone={user?.phone || ""}
        />
      )}

      {/* NIN Verification Popup (shows when NIN is not verified) */}
      {showNinVerifyPopup && (
        <NINVerificationModal
          isOpen={showNinVerifyPopup}
          onClose={() => setShowNinVerifyPopup(false)}
        />
      )}

      {/* MOBILE FLOATING 5-ICON BOTTOM NAVBAR (FOR REGULAR USER ONLY) */}
      {/* Portaled to document.body so ancestor transforms/animations never trap position: fixed */}
      {!isAdmin && mounted && createPortal(
        <div className="fixed inset-x-0 bottom-0 z-[100] lg:hidden pointer-events-none">
          <div className="w-full px-4 sm:px-6 pb-[max(1rem,env(safe-area-inset-bottom))] sm:pb-6">
            <nav
              ref={mobileNavRef}
              className="relative pointer-events-auto bg-[#1a1a1a]/90 backdrop-blur-[10px] border border-white/10 rounded-2xl px-5 py-3 shadow-2xl shadow-black/40 flex items-center justify-around gap-3 sm:gap-6 max-w-[640px] mx-auto"
            >
              {/* Sliding active orb that physically shifts between items */}
              <div
                ref={mobileIndicatorRef}
                aria-hidden="true"
                className="pointer-events-none absolute left-0 top-0 h-10 w-10 rounded-full bg-brand-950/95 border border-brand-500/60 shadow-lg shadow-brand-900/50 opacity-0 z-0"
              />

              {mobilePillItems.map((item, idx) => {
                const Icon = item.icon;
                const isActive = idx === activeMobileIndex;

                if (item.action) {
                  return (
                    <button
                      key={item.label}
                      onClick={item.action}
                      className="relative z-10 flex flex-col items-center group focus:outline-none active:scale-95 transition-transform"
                      title={item.label}
                    >
                      <div
                        ref={(el) => {
                          mobileSlotRefs.current[idx] = el;
                        }}
                        className="h-8 w-8 flex items-center justify-center"
                      >
                        <div
                          ref={(el) => {
                            mobileIconRefs.current[idx] = el;
                          }}
                          className="p-1.5 rounded-full text-stone-400 hover:text-white transition-colors"
                        >
                          <Icon className="h-5 w-5" />
                        </div>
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
                    onClick={() => {
                      if (activeMobileIndex !== -1) {
                        lastMobileNavIndex = activeMobileIndex;
                      }
                    }}
                    className="relative z-10 flex flex-col items-center focus:outline-none active:scale-95 transition-transform"
                    title={item.label}
                  >
                    <div
                      ref={(el) => {
                        mobileSlotRefs.current[idx] = el;
                      }}
                      className="h-8 w-8 flex items-center justify-center"
                    >
                      <div
                        ref={(el) => {
                          mobileIconRefs.current[idx] = el;
                        }}
                        className={`p-1.5 rounded-full transition-colors duration-200 ${
                          isActive
                            ? "text-brand-300"
                            : "text-stone-400 hover:text-white"
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                    </div>
                    <span
                      className={`text-[9px] font-bold mt-0.5 leading-none transition-colors duration-200 ${
                        isActive ? "text-brand-400 font-black" : "text-stone-400"
                      }`}
                    >
                      {item.label}
                    </span>
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
