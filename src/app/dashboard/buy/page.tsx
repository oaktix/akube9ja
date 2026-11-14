"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { 
  ShoppingBag, 
  MagnifyingGlass, 
  Lock, 
  ShieldCheck, 
  CheckCircle, 
  Clock, 
  ArrowRight, 
  ArrowLeft,
  ChatCircleDots, 
  Key, 
  WarningCircle 
} from "@phosphor-icons/react";
import { NairaIcon } from "@/components/ui/NairaIcon";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { useAuth } from "@/context/AuthContext";
import { formatNaira } from "@/lib/utils";
import { Offer } from "@/lib/types";
import { TransactionChatModal } from "@/components/dashboard/TransactionChatModal";
import { EmptyState } from "@/components/ui/EmptyState";
import { getLiveOffers } from "@/lib/supabase/data";

export default function BuyPurchasesPage() {
  const { user } = useAuth();
  const [offers, setOffers] = useState<Offer[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedOfferForChat, setSelectedOfferForChat] = useState<Offer | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  useEffect(() => {
    async function loadOffers() {
      setIsLoading(true);
      try {
        const live = await getLiveOffers();
        setOffers(live || []);
      } catch (err) {
        console.error("Error loading buyer offers from Supabase:", err);
        setOffers([]);
      } finally {
        setIsLoading(false);
      }
    }
    loadOffers();
  }, []);

  const filteredPurchases = offers.filter((offer) => {
    const matchesSearch =
      offer.listingTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
      offer.sellerName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "pending" && (offer.status === "pending" || offer.status === "countered")) ||
      (statusFilter === "escrow" && (offer.status === "in_collection" || offer.status === "escrow_funded" || offer.status === "accepted")) ||
      (statusFilter === "completed" && offer.status === "completed");

    return matchesSearch && matchesStatus;
  });

  return (
    <DashboardLayout
      title="Purchases &amp; Offers"
      subtitle="Track your active purchase offers, fund protected escrow, view confidential OTPs, and chat with sellers."
      showRightRail={true}
    >
      {/* In-app navigation for mobile / iOS devices */}
      <div className="flex items-center gap-2 mb-3">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-600 hover:text-stone-900 bg-white border border-stone-200 px-3 py-1.5 rounded-xl shadow-xs"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Dashboard</span>
        </Link>
      </div>
      {/* Transaction Chat Modal for Buyer */}
      {selectedOfferForChat && (
        <TransactionChatModal
          offer={selectedOfferForChat}
          mode="buyer"
          isOpen={!!selectedOfferForChat}
          onClose={() => setSelectedOfferForChat(null)}
          onUpdateOffer={(updated) => {
            setOffers(offers.map((o) => (o.id === updated.id ? updated : o)));
          }}
        />
      )}

      {/* Buyer Protection Reminder */}
      <div className="rounded-3xl border border-brand-200 bg-brand-50/70 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="rounded-2xl bg-brand-100 p-2 text-brand-800 shrink-0 mt-0.5">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-xs font-black uppercase tracking-wider text-brand-950">
              100% Protected Payment Guarantee
            </h3>
            <p className="text-xs text-brand-900 mt-0.5 leading-relaxed">
              Your money is never sent directly to the seller. Funds are locked securely in our licensed settlement account until you physically inspect the item and read out your 6-digit handshake OTP.
            </p>
          </div>
        </div>
        <Link
          href="/marketplace"
          className="rounded-xl bg-brand-700 px-4 py-2 text-xs font-bold text-white hover:bg-brand-800 shrink-0 text-center"
        >
          Explore Marketplace
        </Link>
      </div>

      {/* Filter and Search Bar */}
      <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs space-y-3">
        <div className="relative">
          <MagnifyingGlass className="absolute left-3 top-2.5 h-3.5 w-3.5 text-stone-400" />
          <input
            type="text"
            placeholder="Search by product name or seller..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-xl border border-stone-200 bg-stone-50 py-2 pl-9 pr-3 text-xs text-stone-900 focus:bg-white focus:border-brand-700 focus:outline-none"
          />
        </div>

        {/* Status Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-[11px] font-bold text-stone-400">Filter:</span>
          {[
            { id: "all", label: "All Outgoing Offers" },
            { id: "escrow", label: "In Escrow & Collection" },
            { id: "pending", label: "Awaiting Response" },
            { id: "completed", label: "Completed" },
          ].map((pill) => (
            <button
              key={pill.id}
              onClick={() => setStatusFilter(pill.id)}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition-all ${
                statusFilter === pill.id
                  ? "bg-stone-900 text-white"
                  : "bg-stone-100 text-stone-600 hover:bg-stone-200"
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>
      </div>

      {/* Outgoing Offers List */}
      <div className="space-y-3">
        {filteredPurchases.length === 0 ? (
          <EmptyState
            icon={ShoppingBag}
            title="No outgoing purchase offers"
            description="You haven't made any offers matching this filter. Explore thousands of verified pre-loved electronics, tech devices, and designer items on the marketplace."
            action={{
              label: "Explore Marketplace",
              href: "/marketplace",
            }}
            secondaryAction={{
              label: "Reset Filter",
              onClick: () => {
                setSearchQuery("");
                setStatusFilter("all");
              },
            }}
          />
        ) : (
          filteredPurchases.map((offer) => {
            const isInCollection = offer.status === "in_collection" || offer.status === "escrow_funded";
            return (
              <div
                key={offer.id}
                className="rounded-3xl border border-stone-200 bg-white p-5 shadow-xs hover:border-brand-300 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-4 min-w-0">
                  <img
                    src={offer.listingImage}
                    alt={offer.listingTitle}
                    className="h-16 w-16 rounded-2xl object-cover border border-stone-200 shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-md ${
                        offer.status === "completed"
                          ? "bg-emerald-100 text-emerald-800"
                          : isInCollection
                          ? "bg-amber-100 text-amber-800"
                          : "bg-blue-100 text-blue-800"
                      }`}>
                        {offer.status.replace("_", " ")}
                      </span>
                      {isInCollection && (
                        <span className="flex items-center gap-1 rounded-md bg-stone-900 px-2 py-0.5 text-[10px] font-mono font-bold text-white">
                          <Key className="h-3 w-3 text-amber-400" />
                          OTP: {offer.otpCode || "892104"}
                        </span>
                      )}
                    </div>
                    <h4 className="text-sm font-black text-stone-900 truncate mt-1">
                      {offer.listingTitle}
                    </h4>
                    <p className="text-xs text-stone-500 mt-0.5">
                      Seller: <strong>{offer.sellerName}</strong> • Offer Amount: <strong className="text-brand-800 font-black">{formatNaira(offer.amountKobo)}</strong>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {isInCollection && (
                    <Link
                      href={`/collection?offer=${offer.id}`}
                      className="flex items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-amber-700 transition-all"
                    >
                      <Key className="h-4 w-4" />
                      <span>Collection Terminal</span>
                    </Link>
                  )}
                  <button
                    onClick={() => setSelectedOfferForChat(offer)}
                    className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-all shadow-xs ${
                      isInCollection
                        ? "bg-stone-100 text-stone-800 hover:bg-stone-200 border border-stone-200"
                        : "bg-brand-700 text-white hover:bg-brand-800"
                    }`}
                  >
                    <ChatCircleDots className="h-4 w-4" />
                    <span>
                      {isInCollection ? "Chat & Audit" : "Open Chat & Audit Trail"}
                    </span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </DashboardLayout>
  );
}

