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
        <div className="rounded-3xl border border-amber-200 bg-gradient-to-r from-amber-50 to-orange-50 p-5 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="rounded-2xl bg-amber-100 p-2.5 text-amber-800 shrink-0 mt-0.5">
                <Lock className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-black uppercase tracking-wider text-amber-900">
                    Collection Action Required
                  </span>
                  <span className="rounded-full bg-amber-200 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                    Payment Protected
                  </span>
                </div>
                <h3 className="text-sm font-black text-stone-900 mt-1">
                  {pendingCollectionOffer.listingTitle}
                </h3>
                <p className="text-xs text-stone-600 mt-0.5">
                  Handshake scheduled with <strong>{pendingCollectionOffer.buyerName}</strong>. Once physically inspected, verify the buyer&apos;s 6-digit OTP to release {formatNaira(pendingCollectionOffer.amountKobo)}.
                </p>
              </div>
            </div>

            <Link
              href={`/collection?offer=${pendingCollectionOffer.id}`}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-amber-700 transition-colors shrink-0"
            >
              <span>Open Collection Terminal</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      )}

      {/* 3 Dedicated Service Router Hub Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Hub Card 1: SELL & LISTINGS */}
        <Link
          href="/dashboard/sell"
          className="group rounded-3xl border border-stone-200 bg-white p-6 shadow-xs hover:shadow-md hover:border-brand-500/50 transition-all flex flex-col justify-between"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-700 group-hover:bg-brand-700 group-hover:text-white transition-colors">
                <Tag className="h-6 w-6" />
              </div>
              <span className="text-xs font-bold text-brand-700 bg-brand-50 px-2.5 py-1 rounded-full">
                6 Active
              </span>
            </div>
            <div>
              <h3 className="text-base font-black text-stone-900 group-hover:text-brand-800 transition-colors">
                Listings &amp; Inventory
              </h3>
              <p className="text-xs text-stone-500 mt-1 leading-relaxed">
                Edit existing listings, add items, and view incoming buyer offers with real-time audit trail.
              </p>
            </div>
          </div>
          <div className="pt-4 mt-4 border-t border-stone-100 flex items-center justify-between text-xs font-bold text-brand-800">
            <span>Manage Listings &amp; Offers</span>
            <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </Link>

        {/* Hub Card 2: BUY & PURCHASES */}
        <Link
          href="/dashboard/buy"
          className="group rounded-3xl border border-stone-200 bg-white p-6 shadow-xs hover:shadow-md hover:border-brand-500/50 transition-all flex flex-col justify-between"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-700 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                <ShoppingBag className="h-6 w-6" />
              </div>
              <span className="text-xs font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-full">
                3 Outgoing
              </span>
            </div>
            <div>
              <h3 className="text-base font-black text-stone-900 group-hover:text-blue-800 transition-colors">
                Buy &amp; Outgoing Offers
              </h3>
              <p className="text-xs text-stone-500 mt-1 leading-relaxed">
                Track your active offers to sellers, fund purchases securely, view confidential OTPs, and chat.
              </p>
            </div>
          </div>
          <div className="pt-4 mt-4 border-t border-stone-100 flex items-center justify-between text-xs font-bold text-blue-800">
            <span>View Purchases &amp; OTPs</span>
            <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </Link>

        {/* Hub Card 3: ESCROW WALLET */}
        <Link
          href="/dashboard/wallet"
          className="group rounded-3xl border border-stone-200 bg-white p-6 shadow-xs hover:shadow-md hover:border-brand-500/50 transition-all flex flex-col justify-between"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                <Wallet className="h-6 w-6" />
              </div>
              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                ₦1,485,000
              </span>
            </div>
            <div>
              <h3 className="text-base font-black text-stone-900 group-hover:text-emerald-800 transition-colors">
                Escrow Wallet &amp; Payouts
              </h3>
              <p className="text-xs text-stone-500 mt-1 leading-relaxed">
                Withdraw cleared funds to your BVN-verified bank account, deposit escrow, and view double-entry statements.
              </p>
            </div>
          </div>
          <div className="pt-4 mt-4 border-t border-stone-100 flex items-center justify-between text-xs font-bold text-emerald-800">
            <span>Manage Balance &amp; BVN</span>
            <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </Link>
      </div>

      {/* Quick Snippets Section */}
      <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-xs space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-black text-stone-900">
              Recent Negotiation &amp; Offer Activity
            </h3>
            <p className="text-xs text-stone-500">
              Click any transaction offer to open the live chat audit trail
            </p>
          </div>
          <Link
            href="/dashboard/sell"
            className="text-xs font-bold text-brand-700 hover:text-brand-900"
          >
            View All Offers
          </Link>
        </div>

        <div className="divide-y divide-stone-100">
          {offers.length === 0 ? (
            <div className="py-8 text-center space-y-1">
              <p className="text-xs font-semibold text-stone-600">No active offers or transactions</p>
              <p className="text-[11px] text-stone-400">Buyer offers and collection checkpoints will appear here in real-time.</p>
            </div>
          ) : (
            offers.slice(0, 3).map((offer) => {
              const isInCollection = offer.status === "in_collection";
              return (
              <div
                key={offer.id}
                className="py-3.5 flex items-center justify-between gap-4 cursor-pointer hover:bg-stone-50/80 px-2 rounded-2xl transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={offer.listingImage}
                    alt={offer.listingTitle}
                    className="h-12 w-12 rounded-xl object-cover border border-stone-200 shrink-0"
                  />
                  <div className="min-w-0">
                    <h4 className="text-xs font-bold text-stone-900 truncate">
                      {offer.listingTitle}
                    </h4>
                    <div className="flex items-center gap-2 mt-0.5 text-[11px] text-stone-500">
                      <span>Buyer: <strong>{offer.buyerName}</strong></span>
                      <span>•</span>
                      <span className="text-brand-800 font-bold">{formatNaira(offer.amountKobo)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-md ${
                    offer.status === "completed"
                      ? "bg-emerald-100 text-emerald-800"
                      : isInCollection
                      ? "bg-amber-100 text-amber-800"
                      : "bg-blue-100 text-blue-800"
                  }`}>
                    {offer.status.replace("_", " ")}
                  </span>
                  {isInCollection ? (
                    <Link
                      href={`/collection?offer=${offer.id}`}
                      className="flex items-center gap-1 rounded-lg bg-amber-100 px-2 py-1 text-[10px] font-bold text-amber-800 hover:bg-amber-200 transition-colors"
                    >
                      <Key className="h-3 w-3" />
                      OTP
                    </Link>
                  ) : (
                    <button onClick={() => setSelectedOffer(offer)}>
                      <ArrowRight className="h-4 w-4 text-stone-400" />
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

