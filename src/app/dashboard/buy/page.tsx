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
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { useAuth } from "@/context/AuthContext";
import { formatNaira } from "@/lib/utils";
import { Offer } from "@/lib/types";
import { TransactionChatModal } from "@/components/dashboard/TransactionChatModal";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";
import { getLiveOffers, isSupabaseConfigured } from "@/lib/supabase/data";
import { createClient } from "@/lib/supabase/client";

const PAGE_SIZE = 10;

export default function BuyPurchasesPage() {
  const { user } = useAuth();
  const [offers, setOffers] = useState<Offer[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedOfferForChat, setSelectedOfferForChat] = useState<Offer | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    async function loadOffers() {
      setIsLoading(true);
      try {
        const live = await getLiveOffers(user?.id, "buyer");
        setOffers(live || []);
      } catch (err) {
        console.error("Error loading buyer offers:", err);
        setOffers([]);
      } finally {
        setIsLoading(false);
      }
    }
    loadOffers();
  }, [user?.id]);

  // Real-time subscription and fast polling for live buyer offers
  useEffect(() => {
    // Fast polling fallback to guarantee live updates without reloading
    const pollInterval = setInterval(async () => {
      try {
        const live = await getLiveOffers(user?.id, "buyer");
        if (live) setOffers(live);
      } catch (e) {
        // quiet poll
      }
    }, 4000);

    if (!user?.id || !isSupabaseConfigured()) {
      return () => clearInterval(pollInterval);
    }

    const supabase = createClient();
    const channel = supabase
      .channel(`buyer-offers-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "offers",
          filter: `buyer_id=eq.${user.id}`,
        },
        async () => {
          try {
            const updated = await getLiveOffers(user.id, "buyer");
            setOffers(updated || []);
          } catch (err) {
            console.error("Failed to refresh buyer offers in real-time:", err);
          }
        }
      )
      .subscribe();

    return () => {
      clearInterval(pollInterval);
      supabase.removeChannel(channel);
    };
  }, [user?.id]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, statusFilter]);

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

  const totalPages = Math.ceil(filteredPurchases.length / PAGE_SIZE) || 1;
  const paginatedPurchases = filteredPurchases.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <DashboardLayout
      title="Purchases &amp; Offers"
      subtitle="Track your active purchase offers, fund protected escrow, view confidential OTPs, and chat with sellers."
      showRightRail={true}
    >
      {/* Sub-nav back pill */}
      <div className="flex items-center gap-2 mb-2">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-[#1d1d1f] bg-white border border-[#e0e0e0] px-3.5 py-1.5 rounded-full active:scale-[0.95] transition-all"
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
      <div className="rounded-[18px] border border-brand-200 bg-brand-50/50 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="rounded-full bg-brand-100 p-2 text-brand-800 shrink-0 mt-0.5">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-brand-950">
              100% Protected Payment Guarantee
            </h3>
            <p className="text-xs text-stone-600 mt-0.5 leading-relaxed">
              Funds are never sent directly to unverified sellers. Money is locked securely in audited escrow until you physically inspect the item and read out your 6-digit handshake OTP.
            </p>
          </div>
        </div>
        <Link
          href="/marketplace"
          className="rounded-full bg-brand-600 px-5 py-2 text-xs font-medium text-white hover:bg-brand-700 active:scale-[0.95] transition-all shrink-0 text-center"
        >
          Explore Catalog
        </Link>
      </div>

      {/* Filter and Search Bar */}
      <div className="rounded-[18px] border border-[#e0e0e0] bg-white p-4 space-y-3">
        <div className="relative">
          <MagnifyingGlass className="absolute left-3.5 top-3 h-3.5 w-3.5 text-stone-400" />
          <input
            type="text"
            placeholder="Search by product name or seller..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-full border border-[#e0e0e0] bg-[#fafafc] py-2 pl-9 pr-4 text-xs text-[#1d1d1f] focus:bg-white focus:border-[#1d1d1f] focus:outline-none transition-colors"
          />
        </div>

        {/* Status Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-[11px] font-medium text-stone-400">Filter:</span>
          {[
            { id: "all", label: "All Outgoing Offers" },
            { id: "escrow", label: "In Escrow & Collection" },
            { id: "pending", label: "Awaiting Response" },
            { id: "completed", label: "Completed" },
          ].map((pill) => (
            <button
              key={pill.id}
              onClick={() => setStatusFilter(pill.id)}
              className={`rounded-full px-3.5 py-1 text-xs font-medium active:scale-[0.95] transition-all ${
                statusFilter === pill.id
                  ? "bg-[#1d1d1f] text-white"
                  : "bg-[#f5f5f7] text-stone-600 hover:text-stone-900 border border-[#e0e0e0]"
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
            description="You haven't made any offers matching this filter. Explore verified pre-loved electronics, tech devices, and designer items on the marketplace."
            action={{
              label: "Explore Marketplace",
              href: "/marketplace",
            }}
            secondaryAction={{
              label: "Reset Filter",
              onClick: () => {
                setSearchQuery("");
                setStatusFilter("all");
                setCurrentPage(1);
              },
            }}
          />
        ) : (
          <>
            {paginatedPurchases.map((offer) => {
              const isInCollection = offer.status === "in_collection" || offer.status === "escrow_funded";
              return (
                <div
                  key={offer.id}
                  className="rounded-[18px] border border-[#e0e0e0] bg-white p-5 hover:border-stone-400 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                <div className="flex items-start gap-4 min-w-0">
                  <img
                    src={offer.listingImage}
                    alt={offer.listingTitle}
                    className="h-14 w-14 rounded-[12px] object-cover border border-[#e0e0e0] shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] font-medium uppercase px-2.5 py-0.5 rounded-full border ${
                        offer.status === "completed"
                          ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                          : isInCollection
                          ? "bg-amber-50 text-amber-900 border-amber-200"
                          : "bg-[#f5f5f7] text-stone-700 border-[#e0e0e0]"
                      }`}>
                        {offer.status.replace("_", " ")}
                      </span>
                      {isInCollection && (
                        <span className="flex items-center gap-1 rounded-full bg-[#1d1d1f] px-2.5 py-0.5 text-[10px] font-mono font-medium text-white">
                          <Key className="h-3 w-3 text-amber-400" />
                          OTP: {offer.otpCode}
                        </span>
                      )}
                    </div>
                    <h4 className="text-sm font-semibold text-[#1d1d1f] truncate mt-1">
                      {offer.listingTitle}
                    </h4>
                    <p className="text-xs text-stone-500 mt-0.5">
                      Seller: <strong>{offer.sellerName}</strong> • Offer: <strong className="text-[#1d1d1f]">{formatNaira(offer.amountKobo)}</strong>
                    </p>
                    {offer.higherBidKobo && (
                      <p className="mt-1 text-[11px] font-medium text-amber-700">
                        Another buyer has offered {formatNaira(offer.higherBidKobo)}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {isInCollection && (
                    <Link
                      href={`/collection?offer=${offer.id}`}
                      className="flex items-center gap-1.5 rounded-full bg-brand-600 px-4 py-2 text-xs font-medium text-white hover:bg-brand-700 active:scale-[0.95] transition-all"
                    >
                      <Key className="h-3.5 w-3.5" />
                      <span>Collection Terminal</span>
                    </Link>
                  )}
                  <button
                    onClick={() => setSelectedOfferForChat(offer)}
                    className={`flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium active:scale-[0.95] transition-all ${
                      isInCollection
                        ? "bg-white text-[#1d1d1f] hover:bg-stone-50 border border-[#d2d2d7]"
                        : "bg-brand-600 text-white hover:bg-brand-700"
                    }`}
                  >
                    <ChatCircleDots className="h-3.5 w-3.5" />
                    <span>
                      {isInCollection ? "Chat & Audit" : "Open Message Thread"}
                    </span>
                  </button>
                </div>
              </div>
            );
          })}
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
            />
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
