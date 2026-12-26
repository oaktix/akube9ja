"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  TrendUp,
  Package,
  Lock,
  ShieldCheck,
  ArrowRight,
  Tag,
  ShoppingBag,
  Wallet,
  Clock,
  CheckCircle,
  WarningCircle,
  Sparkle,
  ArrowUpRight,
  Plus,
  Key,
  Copy,
  Check,
  Buildings,
  Phone,
  Shield,
  Eye,
  EyeSlash,
} from "@phosphor-icons/react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { NINVerificationModal } from "@/components/auth/NINVerificationModal";
import { useAuth } from "@/context/AuthContext";
import { useBalanceVisibility } from "@/hooks/useBalanceVisibility";
import { formatNaira } from "@/lib/utils";
import { TransactionChatModal } from "@/components/dashboard/TransactionChatModal";
import { Offer } from "@/lib/types";
import { getLiveOffers, getLiveWallet, mapDbOfferToType, isSupabaseConfigured } from "@/lib/supabase/data";
import { createClient } from "@/lib/supabase/client";
import { MapPin, CreditCard } from "@phosphor-icons/react";
import { ReviewPromptModal } from "@/components/dashboard/ReviewPromptModal";

export default function DashboardHomePage() {
  const { user, isPhoneVerified, isNinVerified, isBvnVerified, isAdmin, refreshProfile } = useAuth();
  const { isBalanceHidden, toggleBalanceVisibility } = useBalanceVisibility();
  const [offers, setOffers] = useState<Offer[]>([]);
  const [selectedOffer, setSelectedOffer] = useState<Offer | null>(null);
  const [activeListingsCount, setActiveListingsCount] = useState<number | null>(null);
  const [outgoingOffersCount, setOutgoingOffersCount] = useState<number | null>(null);
  const [wallet, setWallet] = useState<{
    availableBalanceKobo: number;
    escrowLockedKobo: number;
    virtualAccountNumber: string;
    virtualBankName: string;
  } | null>(null);
  const [copiedAccount, setCopiedAccount] = useState(false);
  const [needsNinReverify, setNeedsNinReverify] = useState(!user?.dateOfBirth && !!isNinVerified);
  const [showNinReverifyModal, setShowNinReverifyModal] = useState(false);
  const [strikes, setStrikes] = useState<{ strikes: number; remainingBeforeBan: number; isBanned: boolean; bannedAt: string | null; banReason: string | null; fullName: string | null } | null>(null);
  const [showReviewPrompt, setShowReviewPrompt] = useState(false);
  const [pendingReviewOffer, setPendingReviewOffer] = useState<Offer | null>(null);
  const [showReviewModal, setShowReviewModal] = useState(false);

  // Sync verification status from database so checklist cards disappear when complete
  useEffect(() => {
    if (user?.id && refreshProfile) {
      refreshProfile();
    }
  }, [user?.id, refreshProfile]);

  // Re-evaluate NIN re-verification need when user data changes
  useEffect(() => {
    setNeedsNinReverify(!user?.dateOfBirth && !!user?.isNinVerified);
  }, [user]);

  useEffect(() => {
    async function loadDashboardData() {
      try {
        const live = await getLiveOffers(user?.id, "all");
        setOffers(live || []);
        if (user?.id) {
          const outgoing = (live || []).filter((o) => o.buyerId === user.id);
          setOutgoingOffersCount(outgoing.length);
        } else {
          setOutgoingOffersCount(0);
        }
      } catch (err) {
        setOffers([]);
        setOutgoingOffersCount(0);
      }

      if (user?.id) {
        try {
          const [liveWallet, listingsRes, strikesRes] = await Promise.all([
            getLiveWallet(user.id),
            fetch(`/api/listings?sellerId=${user.id}`).then((r) => r.json()).catch(() => ({ success: false })),
            fetch(`/api/strikes?sellerId=${user.id}`).then((r) => r.json()).catch(() => ({ success: false })),
          ]);

          if (liveWallet) {
            setWallet({
              availableBalanceKobo: liveWallet.availableBalanceKobo,
              escrowLockedKobo: liveWallet.escrowLockedKobo,
              virtualAccountNumber: liveWallet.virtualAccountNumber,
              virtualBankName: liveWallet.virtualBankName,
            });
          }

          if (listingsRes?.success && Array.isArray(listingsRes.listings)) {
            const active = listingsRes.listings.filter((l: any) => l.status !== "deleted" && l.status !== "removed");
            setActiveListingsCount(active.length);
          } else {
            setActiveListingsCount(0);
          }

          if (strikesRes?.success) {
            setStrikes({
              strikes: strikesRes.strikes || 0,
              remainingBeforeBan: strikesRes.remainingBeforeBan ?? 0,
              isBanned: strikesRes.isBanned ?? false,
              bannedAt: strikesRes.bannedAt ?? null,
              banReason: strikesRes.banReason ?? null,
              fullName: strikesRes.fullName ?? null,
            });
          }
        } catch {
          setActiveListingsCount(0);
        }
      } else {
        setActiveListingsCount(0);
      }
    }
    loadDashboardData();
  }, [user?.id, user?.dateOfBirth]);

  // Detect pending reviews: offers completed/cancelled 24-48h ago where user hasn't reviewed yet
  useEffect(() => {
    async function detectPendingReviews() {
      if (!user?.id) return;
      try {
        const now = new Date();
        const cutoff48h = new Date(now.getTime() - 48 * 60 * 60 * 1000);
        const cutoff24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);

        // Fetch offers where user is a party and status is completed or cancelled
        const res = await fetch("/api/offers?role=all");
        if (!res.ok) return;
        const json = await res.json();
        const userOffers = json.offers || [];

        // Fetch existing reviews by this user to avoid double-prompting
        const revRes = await fetch(`/api/reviews?reviewerId=${encodeURIComponent(user.id)}`);
        let reviewedOfferIds: string[] = [];
        if (revRes.ok) {
          const revJson = await revRes.json();
          reviewedOfferIds = (revJson.reviews || []).map((r: any) => r.offer_id);
        }

        const pending = userOffers.find((o: any) => {
          if (!["completed", "cancelled"].includes(o.status)) return false;
          if (reviewedOfferIds.includes(o.id)) return false;
          const updatedAt = new Date(o.updated_at || o.created_at);
          return updatedAt >= cutoff48h && updatedAt <= cutoff24h;
        });

        if (pending) {
          setPendingReviewOffer(mapDbOfferToType(pending));
          setShowReviewPrompt(true);
        }
      } catch (e) {
        console.warn("Failed to detect pending reviews:", e);
      }
    }
    detectPendingReviews();
  }, [user?.id, offers]);

  // Real-time subscriptions and fast polling for dashboard offers and wallet
  useEffect(() => {
    const reloadOffers = async () => {
      try {
        const live = await getLiveOffers(user?.id, "all");
        setOffers(live || []);
        if (user?.id) {
          const outgoing = (live || []).filter((o) => o.buyerId === user.id);
          setOutgoingOffersCount(outgoing.length);
        }
      } catch (err) {
        console.error("Error refreshing dashboard offers in real-time:", err);
      }
    };

    const reloadWallet = async () => {
      if (!user?.id) return;
      try {
        const liveWallet = await getLiveWallet(user.id);
        if (liveWallet) {
          setWallet({
            availableBalanceKobo: liveWallet.availableBalanceKobo,
            escrowLockedKobo: liveWallet.escrowLockedKobo,
            virtualAccountNumber: liveWallet.virtualAccountNumber,
            virtualBankName: liveWallet.virtualBankName,
          });
        }
      } catch (err) {
        console.error("Error refreshing dashboard wallet in real-time:", err);
      }
    };

    // Fast polling fallback to guarantee live data updates
    const pollInterval = setInterval(() => {
      reloadOffers();
      reloadWallet();
    }, 4000);

    if (!user?.id || !isSupabaseConfigured()) {
      return () => clearInterval(pollInterval);
    }

    const supabase = createClient();

    // 1. Subscribe to offers changes (as buyer and as seller)
    const offersBuyerChannel = supabase
      .channel(`dashboard-offers-buyer-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "offers",
          filter: `buyer_id=eq.${user.id}`,
        },
        () => reloadOffers()
      )
      .subscribe();

    const offersSellerChannel = supabase
      .channel(`dashboard-offers-seller-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "offers",
          filter: `seller_id=eq.${user.id}`,
        },
        () => reloadOffers()
      )
      .subscribe();

    // 2. Subscribe to wallet changes
    const walletChannel = supabase
      .channel(`dashboard-wallet-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "wallets",
          filter: `user_id=eq.${user.id}`,
        },
        () => reloadWallet()
      )
      .subscribe();

    return () => {
      clearInterval(pollInterval);
      supabase.removeChannel(offersBuyerChannel);
      supabase.removeChannel(offersSellerChannel);
      supabase.removeChannel(walletChannel);
    };
  }, [user?.id]);

  const handleCopyAccount = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const acc = wallet?.virtualAccountNumber || "";
    if (!acc || acc === "—") return;
    navigator.clipboard.writeText(acc);
    setCopiedAccount(true);
    setTimeout(() => setCopiedAccount(false), 2000);
  };

  const handleSubmitReview = async (rating: number, comment: string) => {
    if (!pendingReviewOffer || !user?.id) return;
    const revieweeId = pendingReviewOffer.buyerId === user.id ? pendingReviewOffer.sellerId : pendingReviewOffer.buyerId;
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          offerId: pendingReviewOffer.id,
          revieweeId,
          rating,
          comment,
          reviewerId: user.id,
        }),
      });
      if (res.ok) {
        setShowReviewPrompt(false);
        setPendingReviewOffer(null);
        setShowReviewModal(false);
        // Refresh offers to reflect new state
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("review-submitted"));
        }
      }
    } catch (e) {
      console.error("Failed to submit review:", e);
    }
  };

  // Active actionable offer needing attention
  const pendingCollectionOffer = offers.find((o) => o.status === "in_collection");

  return (
    <DashboardLayout
      title="Dashboard Hub"
      subtitle={`Welcome back, ${user?.name || "Member"}. Manage listings, offers & escrow.`}
      showRightRail={true}
    >
      {/* Transaction Chat Modal */}
      {selectedOffer && (
        <TransactionChatModal
          offer={selectedOffer}
          mode={selectedOffer.sellerId === user?.id ? "seller" : "buyer"}
          isOpen={!!selectedOffer}
          onClose={() => setSelectedOffer(null)}
          onUpdateOffer={(updated) => {
            setOffers(offers.map((o) => (o.id === updated.id ? updated : o)));
          }}
        />
      )}

      {/* 1. Welcome Greeting Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200/70 text-emerald-800 text-[11px] font-medium">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              {isAdmin ? "Administrator" : user?.isNinVerified ? "Verified Account" : "Verification Pending"}
            </span>
            <span className="text-xs text-stone-400">ID: {user?.id ? user.id.slice(0, 8) : "AKB-2026"}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#1d1d1f] mt-1.5">
            Welcome back, {user?.name || "Member"}
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 mt-0.5">
            Here is your live escrow overview, active listings, and handshake settlements.
          </p>
        </div>

        {/* Seller Strike Display */}
        {strikes && strikes.strikes > 0 && (
          <div className="flex items-center gap-2 px-3 py-2 rounded-full border border-rose-200 bg-rose-50 text-rose-800 text-[11px] font-semibold">
            <span className="h-2 w-2 rounded-full bg-rose-600 animate-pulse" />
            <span>{strikes.strikes} strike{strikes.strikes > 1 ? "s" : ""}</span>
            <span>•</span>
            <span>{strikes.remainingBeforeBan} left before ban</span>
          </div>
        )}

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Link
            href="/dashboard/sell"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#1d1d1f] px-4 py-2 text-xs font-medium text-white hover:bg-black active:scale-[0.95] transition-all shadow-sm"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Listing</span>
          </Link>
          <Link
            href="/marketplace"
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 bg-white px-4 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50 active:scale-[0.95] transition-all"
          >
            <span>Browse Market</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-stone-400" />
          </Link>
        </div>
      </div>

      {/* 2. Top Wallet Snippet */}
      <div className="relative overflow-hidden rounded-[20px] bg-[#1d1d1f] p-6 text-white shadow-md border border-[#2d2d2f]">
        {/* Subtle ambient lighting */}
        <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-brand-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-10 right-28 h-36 w-36 rounded-full bg-emerald-500/10 blur-2xl" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          {/* Left: Balances & Dedicated Funding Details */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-emerald-400">
                <Wallet className="h-4 w-4" weight="bold" />
              </div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-300">
                Protected Escrow Wallet
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-medium text-emerald-300 border border-emerald-500/30">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                NIBSS Ready
              </span>
            </div>

            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <div className="flex items-center gap-3">
                <div className="text-3xl sm:text-4xl font-semibold tracking-tight text-white transition-all duration-200">
                  {isBalanceHidden ? "₦••••••" : formatNaira(wallet?.availableBalanceKobo ?? 0)}
                </div>
                <button
                  type="button"
                  onClick={toggleBalanceVisibility}
                  aria-label={isBalanceHidden ? "Show wallet balance" : "Hide wallet balance"}
                  title={isBalanceHidden ? "Show balance" : "Hide balance"}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-stone-300 hover:bg-white/20 hover:text-white active:scale-90 transition-all"
                >
                  {isBalanceHidden ? (
                    <EyeSlash weight="bold" className="h-4 w-4" />
                  ) : (
                    <Eye weight="bold" className="h-4 w-4" />
                  )}
                </button>
              </div>
              <span className="text-xs text-stone-400 font-normal">
                Available Cleared Funds
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-stone-400 pt-1">
              <div className="flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 text-amber-400" />
                <span>Locked in Escrow:</span>
                <strong className="text-stone-200 font-semibold">
                  {isBalanceHidden ? "₦••••••" : formatNaira(wallet?.escrowLockedKobo ?? 0)}
                </strong>
              </div>
              <span className="text-stone-600 hidden sm:inline">•</span>
              <div className="flex items-center gap-1.5">
                <Buildings className="h-3.5 w-3.5 text-stone-400" />
                <span>Instant Funding:</span>
                <button
                  type="button"
                  onClick={handleCopyAccount}
                  className="inline-flex items-center gap-1 rounded-md bg-white/10 px-2 py-0.5 font-mono text-xs text-white hover:bg-white/20 active:scale-95 transition-all"
                  title="Click to copy account number"
                >
                  <span>{wallet?.virtualAccountNumber ?? "—"}</span>
                  {copiedAccount ? (
                    <Check className="h-3 w-3 text-emerald-400" />
                  ) : (
                    <Copy className="h-3 w-3 text-stone-400" />
                  )}
                </button>
                <span className="text-[11px] text-stone-400">
                  ({wallet?.virtualBankName ?? "Dedicated Reserve"})
                </span>
              </div>
            </div>
          </div>

          {/* Right: Tactile Quick Action Pills */}
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 shrink-0 pt-2 lg:pt-0 border-t border-white/10 lg:border-t-0">
            <Link
              href="/dashboard/wallet?action=withdraw"
              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-brand-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-brand-500 active:scale-[0.95] transition-all shadow-sm"
            >
              <ArrowUpRight className="h-3.5 w-3.5" />
              <span>Withdraw (BVN)</span>
            </Link>
            <Link
              href="/dashboard/wallet?action=fund"
              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-white/10 hover:bg-white/20 px-4 py-2.5 text-xs font-semibold text-white active:scale-[0.95] transition-all border border-white/15"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Top-up / Deposit</span>
            </Link>
            <Link
              href="/dashboard/wallet"
              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-white/5 hover:bg-white/10 px-3.5 py-2.5 text-xs font-medium text-stone-300 hover:text-white active:scale-[0.95] transition-all"
            >
              <span>Ledger</span>
              <ArrowRight className="h-3.5 w-3.5 text-stone-400" />
            </Link>
          </div>
        </div>
      </div>

      {/* 3. Top Banner Alert: Action Required */}
      {pendingCollectionOffer && (
        <div className="rounded-[18px] border border-amber-200 bg-amber-50/50 p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="rounded-full bg-amber-100 p-2.5 text-amber-900 shrink-0 mt-0.5">
                <Lock className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-900">
                    Handshake Action Required
                  </span>
                  <span className="rounded-full bg-amber-200/80 px-2.5 py-0.5 text-[10px] font-medium text-amber-900">
                    Payment Protected
                  </span>
                </div>
                <h3 className="text-sm font-semibold text-[#1d1d1f] mt-1">
                  {pendingCollectionOffer.listingTitle}
                </h3>
                <p className="text-xs text-stone-600 mt-0.5 leading-relaxed">
                  Scheduled with <strong>{pendingCollectionOffer.buyerName}</strong>. Physically inspect item, then verify the 6-digit OTP to release {formatNaira(pendingCollectionOffer.amountKobo)}.
                </p>
              </div>
            </div>

            <Link
              href={`/collection?offer=${pendingCollectionOffer.id}`}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-brand-600 px-5 py-2.5 text-xs font-medium text-white hover:bg-brand-700 active:scale-[0.95] transition-all shrink-0"
            >
              <span>Open Collection Terminal</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      )}

      {/* 4. Phone Verification Required Card */}
      {!isAdmin && !isPhoneVerified && (
        <div className="rounded-[18px] border border-rose-200 bg-rose-50/50 p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="rounded-full bg-rose-100 p-2.5 text-rose-900 shrink-0 mt-0.5">
                <Phone className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-rose-900">
                    Phone Verification Required
                  </span>
                  <span className="rounded-full bg-rose-200/80 px-2.5 py-0.5 text-[10px] font-medium text-rose-900">
                    Action Needed
                  </span>
                </div>
                <h3 className="text-sm font-semibold text-[#1d1d1f] mt-1">
                  Verify your phone number
                </h3>
                <p className="text-xs text-stone-600 mt-0.5 leading-relaxed">
                  Your phone number has not been verified. Please verify it to secure your account and continue using escrow trading.
                </p>
              </div>
            </div>

            <Link
              href="/dashboard/settings/profile"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-rose-600 px-5 py-2.5 text-xs font-medium text-white hover:bg-rose-700 active:scale-[0.95] transition-all shrink-0"
            >
              <span>Verify Phone Number</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      )}

      {/* 5. Account Completion Checklist (admins are exempt) */}
      {!isAdmin && (
      <div className="rounded-[18px] border border-[#e0e0e0] bg-white p-6 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-[#1d1d1f]">Account Completion</h3>
          <span className="text-[10px] font-medium text-stone-400">
            Complete these steps to unlock full trading
          </span>
        </div>

        <div className="space-y-2.5">
          {/* NIN Verification */}
          {!isNinVerified && (
            <div className="group relative border rounded-[14px] bg-stone-50 p-3.5 transition-all duration-300">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <ShieldCheck className="h-4 w-4 text-brand-600 shrink-0" />
                  <div>
                    <div className="text-xs font-semibold text-stone-800">Verify NIN</div>
                    <div className="text-[10px] text-stone-500">
                      National ID verification is required before you can make offers or list items.
                    </div>
                  </div>
                </div>
                <Link
                  href="/dashboard/settings/security"
                  className="inline-flex items-center gap-1.5 rounded-full border border-brand-600 bg-brand-600 px-3 py-1 text-[10px] font-bold text-white hover:bg-brand-700 active:scale-95 transition-all group-hover:border-brand-700"
                >
                  <span>Verify Now</span>
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          )}

          {/* NIN Re-verification (missing date of birth) */}
          {needsNinReverify && (
            <div className="group relative border rounded-[14px] bg-amber-50 p-3.5 transition-all duration-300">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <ShieldCheck className="h-4 w-4 text-amber-600 shrink-0" />
                  <div>
                    <div className="text-xs font-semibold text-stone-800">Re-verify NIN</div>
                    <div className="text-[10px] text-amber-600">
                      Your NIN record is missing date of birth. Please re-verify your NIN to complete identity setup.
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => setShowNinReverifyModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-amber-600 bg-amber-600 px-3 py-1 text-[10px] font-bold text-white hover:bg-amber-700 active:scale-95 transition-all group-hover:border-amber-700"
                >
                  <span>Re-verify</span>
                  <ArrowRight className="h-3 w-3" />
                </button>
              </div>
            </div>
          )}

          {/* Phone Verification */}
          {!isPhoneVerified && (
            <div className="group relative border rounded-[14px] bg-stone-50 p-3.5 transition-all duration-300">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Phone className="h-4 w-4 text-brand-600 shrink-0" />
                  <div>
                    <div className="text-xs font-semibold text-stone-800">Verify Phone Number</div>
                    <div className="text-[10px] text-stone-500">
                      Phone verification secures your account and enables escrow trading.
                    </div>
                  </div>
                </div>
                <Link
                  href="/dashboard/settings/profile"
                  className="inline-flex items-center gap-1.5 rounded-full border border-brand-600 bg-brand-600 px-3 py-1 text-[10px] font-bold text-white hover:bg-brand-700 active:scale-95 transition-all group-hover:border-brand-700"
                >
                  <span>Verify Now</span>
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          )}

          {/* Address */}
          {!user?.address?.city && !user?.address?.state && (
            <div className="group relative border rounded-[14px] bg-stone-50 p-3.5 transition-all duration-300">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <MapPin className="h-4 w-4 text-brand-600 shrink-0" />
                  <div>
                    <div className="text-xs font-semibold text-stone-800">Complete Your Address</div>
                    <div className="text-[10px] text-stone-500">
                      Address is required before you can make an offer, list an item, or buy directly.
                    </div>
                  </div>
                </div>
                <Link
                  href="/dashboard/settings/profile"
                  className="inline-flex items-center gap-1.5 rounded-full border border-brand-600 bg-brand-600 px-3 py-1 text-[10px] font-bold text-white hover:bg-brand-700 active:scale-95 transition-all group-hover:border-brand-700"
                >
                  <span>Add Address</span>
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          )}

          {/* BVN (Wallet Setup) */}
          {!isBvnVerified && (
            <div className="group relative border rounded-[14px] bg-stone-50 p-3.5 transition-all duration-300">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <CreditCard className="h-4 w-4 text-brand-600 shrink-0" />
                  <div>
                    <div className="text-xs font-semibold text-stone-800">Verify BVN for Wallet</div>
                    <div className="text-[10px] text-stone-500">
                      BVN verification is required to set up your wallet and withdraw funds.
                    </div>
                  </div>
                </div>
                <Link
                  href="/dashboard/wallet?action=setup"
                  className="inline-flex items-center gap-1.5 rounded-full border border-brand-600 bg-brand-600 px-3 py-1 text-[10px] font-bold text-white hover:bg-brand-700 active:scale-95 transition-all group-hover:border-brand-700"
                >
                  <span>Verify BVN</span>
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          )}

          {/* Profile Picture (required for offers/listings/buy) */}
          {!user?.avatar && (
            <div className="group relative border rounded-[14px] bg-stone-50 p-3.5 transition-all duration-300">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Shield className="h-4 w-4 text-brand-600 shrink-0" />
                  <div>
                    <div className="text-xs font-semibold text-stone-800">Complete Profile Picture</div>
                    <div className="text-[10px] text-stone-500">
                      Upload a clear profile photo so buyers and sellers can recognize you before physical handover.
                    </div>
                  </div>
                </div>
                <Link
                  href="/dashboard/settings/profile"
                  className="inline-flex items-center gap-1.5 rounded-full border border-brand-600 bg-brand-600 px-3 py-1 text-[10px] font-bold text-white hover:bg-brand-700 active:scale-95 transition-all group-hover:border-brand-700"
                >
                  <span>Upload Photo</span>
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
      )}
      {/* 4. Dedicated Service Router Hub Cards (Listings & Outgoing Purchases) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Hub Card 1: SELL & LISTINGS */}
        <Link
          href="/dashboard/sell"
          className="group rounded-[18px] border border-[#e0e0e0] bg-white p-6 active:scale-[0.98] hover:border-stone-400 transition-all flex flex-col justify-between"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#f5f5f7] text-[#1d1d1f] group-hover:bg-[#1d1d1f] group-hover:text-white transition-colors">
                <Tag className="h-5 w-5" />
              </div>
              <span className="text-xs font-medium text-brand-600 bg-brand-50 px-2.5 py-0.5 rounded-full border border-brand-200">
                {activeListingsCount !== null ? `${activeListingsCount} Active Listing${activeListingsCount === 1 ? "" : "s"}` : "Loading..."}
              </span>
            </div>
            <div>
              <h3 className="text-base font-semibold text-[#1d1d1f] tracking-tight">
                Listings &amp; Inventory
              </h3>
              <p className="text-xs text-stone-500 mt-1 leading-relaxed">
                Add pre-loved items, edit condition reports, and review incoming buyer offers with real-time audit logs.
              </p>
            </div>
          </div>
          <div className="pt-4 mt-4 border-t border-[#e0e0e0]/70 flex items-center justify-between text-xs font-medium text-brand-600">
            <span>Manage Inventory &amp; Price</span>
            <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </Link>

        {/* Hub Card 2: BUY & PURCHASES */}
        <Link
          href="/dashboard/buy"
          className="group rounded-[18px] border border-[#e0e0e0] bg-white p-6 active:scale-[0.98] hover:border-stone-400 transition-all flex flex-col justify-between"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#f5f5f7] text-[#1d1d1f] group-hover:bg-[#1d1d1f] group-hover:text-white transition-colors">
                <ShoppingBag className="h-5 w-5" />
              </div>
              <span className="text-xs font-medium text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200">
                {outgoingOffersCount !== null ? `${outgoingOffersCount} Outgoing Offer${outgoingOffersCount === 1 ? "" : "s"}` : "Loading..."}
              </span>
            </div>
            <div>
              <h3 className="text-base font-semibold text-[#1d1d1f] tracking-tight">
                Buy &amp; Outgoing Offers
              </h3>
              <p className="text-xs text-stone-500 mt-1 leading-relaxed">
                Track active offers, lock wallet-to-wallet escrow, view your single-use OTPs, and chat securely with sellers.
              </p>
            </div>
          </div>
          <div className="pt-4 mt-4 border-t border-[#e0e0e0]/70 flex items-center justify-between text-xs font-medium text-blue-700">
            <span>View Purchases &amp; OTPs</span>
            <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </Link>
      </div>

      {/* 5. Quick Activity Section */}
      <div className="rounded-[18px] border border-[#e0e0e0] bg-white p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-[#1d1d1f]">
              Recent Offer Activity
            </h3>
            <p className="text-xs text-stone-500">
              Select an offer to open the handshake message thread
            </p>
          </div>
          <Link
            href="/dashboard/sell"
            className="text-xs font-medium text-brand-600 hover:text-brand-700"
          >
            View All Offers
          </Link>
        </div>

        <div className="divide-y divide-[#e0e0e0]/60">
          {offers.length === 0 ? (
            <div className="py-8 text-center space-y-1">
              <p className="text-xs font-medium text-stone-600">No active offers or transactions</p>
              <p className="text-[11px] text-stone-400">Buyer offers and collection checkpoints will appear here in real-time.</p>
            </div>
          ) : (
            offers.slice(0, 3).map((offer) => {
              const isInCollection = offer.status === "in_collection";
              return (
                <div
                  key={offer.id}
                  className="py-3.5 flex items-center justify-between gap-4 cursor-pointer hover:bg-[#f5f5f7] px-3 rounded-[12px] transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={offer.listingImage}
                      alt={offer.listingTitle}
                      className="h-11 w-11 rounded-[10px] object-cover border border-[#e0e0e0] shrink-0"
                    />
                    <div className="min-w-0">
                      <h4 className="text-xs font-semibold text-[#1d1d1f] truncate">
                        {offer.listingTitle}
                      </h4>
                      <div className="flex items-center gap-2 mt-0.5 text-[11px] text-stone-500">
                        <span>Buyer: <strong>{offer.buyerName}</strong></span>
                        <span>•</span>
                        <span className="text-[#1d1d1f] font-medium">{formatNaira(offer.amountKobo)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className={`text-[10px] font-medium uppercase px-2.5 py-0.5 rounded-full border ${offer.status === "completed"
                        ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                        : isInCollection
                          ? "bg-amber-50 text-amber-900 border-amber-200"
                          : "bg-[#f5f5f7] text-stone-700 border-[#e0e0e0]"
                      }`}>
                      {offer.status.replace("_", " ")}
                    </span>
                    {isInCollection ? (
                      <Link
                        href={`/collection?offer=${offer.id}`}
                        className="flex items-center gap-1 rounded-full bg-brand-600 px-3 py-1 text-[11px] font-medium text-white hover:bg-brand-700 active:scale-[0.95] transition-all"
                      >
                        <Key className="h-3 w-3" />
                        <span>OTP</span>
                      </Link>
                    ) : (
                      <button onClick={() => setSelectedOffer(offer)} className="p-1 rounded-full text-stone-400 hover:text-[#1d1d1f]">
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* NIN Re-verify Instant Popup */}
      {showNinReverifyModal && (
        <NINVerificationModal
          isOpen={showNinReverifyModal}
          onClose={() => setShowNinReverifyModal(false)}
          onVerified={() => refreshProfile()}
        />
      )}

      {/* Review Prompt Modal */}
      {showReviewPrompt && pendingReviewOffer && (
        <ReviewPromptModal
          isOpen={showReviewPrompt}
          onClose={() => setShowReviewPrompt(false)}
          onSubmit={handleSubmitReview}
          revieweeName={
            pendingReviewOffer.buyerId === user?.id
              ? pendingReviewOffer.sellerName
              : pendingReviewOffer.buyerName
          }
          transactionTitle={pendingReviewOffer.listingTitle}
        />
      )}
    </DashboardLayout>
  );
}
