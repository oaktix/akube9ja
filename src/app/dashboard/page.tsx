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
  Key
} from "@phosphor-icons/react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { useAuth } from "@/context/AuthContext";
import { formatNaira } from "@/lib/utils";
import { TransactionChatModal } from "@/components/dashboard/TransactionChatModal";
import { Offer } from "@/lib/types";
import { getLiveOffers } from "@/lib/supabase/data";

export default function DashboardHomePage() {
  const { user } = useAuth();
  const [offers, setOffers] = useState<Offer[]>([]);
  const [selectedOffer, setSelectedOffer] = useState<Offer | null>(null);

  useEffect(() => {
    async function loadDashboardOffers() {
      try {
        const live = await getLiveOffers();
        setOffers(live || []);
      } catch (err) {
        setOffers([]);
      }
    }
    loadDashboardOffers();
  }, []);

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
          mode={selectedOffer.sellerId === "seller-1" ? "seller" : "buyer"}
          isOpen={!!selectedOffer}
          onClose={() => setSelectedOffer(null)}
        />
      )}

      {/* Top Banner Alert: Action Required */}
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

      {/* 3 Dedicated Service Router Hub Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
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
                6 Active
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
            <span>Manage Inventory</span>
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
                3 Outgoing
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

        {/* Hub Card 3: ESCROW WALLET */}
        <Link
          href="/dashboard/wallet"
          className="group rounded-[18px] border border-[#e0e0e0] bg-white p-6 active:scale-[0.98] hover:border-stone-400 transition-all flex flex-col justify-between"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#f5f5f7] text-[#1d1d1f] group-hover:bg-[#1d1d1f] group-hover:text-white transition-colors">
                <Wallet className="h-5 w-5" />
              </div>
              <span className="text-xs font-medium text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                ₦1,485,000
              </span>
            </div>
            <div>
              <h3 className="text-base font-semibold text-[#1d1d1f] tracking-tight">
                Escrow Wallet &amp; Payouts
              </h3>
              <p className="text-xs text-stone-500 mt-1 leading-relaxed">
                Withdraw cleared funds to your verified Nigerian bank account, top up escrow, and inspect ledger statements.
              </p>
            </div>
          </div>
          <div className="pt-4 mt-4 border-t border-[#e0e0e0]/70 flex items-center justify-between text-xs font-medium text-emerald-700">
            <span>Manage Balance &amp; BVN</span>
            <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </Link>
      </div>

      {/* Quick Activity Section */}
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
                    <span className={`text-[10px] font-medium uppercase px-2.5 py-0.5 rounded-full border ${
                      offer.status === "completed"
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
    </DashboardLayout>
  );
}
