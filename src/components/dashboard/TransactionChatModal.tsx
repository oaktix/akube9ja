"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  X,
  PaperPlaneTilt,
  Lock,
  ShieldCheck,
  CheckCircle,
  WarningCircle,
  Clock,
  Key,
  CaretRight,
  ArrowRight,
  Storefront,
  User,
  ShieldWarning,
  ArrowUpRight
} from "@phosphor-icons/react";
import { Offer, TransactionAuditMessage } from "@/lib/types";
import { formatNaira } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";

interface TransactionChatModalProps {
  offer: Offer;
  mode: "seller" | "buyer";
  isOpen: boolean;
  onClose: () => void;
  onUpdateOffer?: (updatedOffer: Offer) => void;
}

export function TransactionChatModal({
  offer,
  mode,
  isOpen,
  onClose,
  onUpdateOffer,
}: TransactionChatModalProps) {
  const router = useRouter();
  const [messages, setMessages] = useState<TransactionAuditMessage[]>(offer.messages || []);
  const [inputText, setInputText] = useState("");
  const [currentStatus, setCurrentStatus] = useState(offer.status);
  const [counterAmount, setCounterAmount] = useState("");
  const [showCounterInput, setShowCounterInput] = useState(false);
  const [enteredOtp, setEnteredOtp] = useState("");
  const [otpError, setOtpError] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [serverOffer, setServerOffer] = useState<Offer>(offer);
  const [hasHigherBid, setHasHigherBid] = useState(false);
  const [higherBidAmount, setHigherBidAmount] = useState<number | null>(null);
  const [biddingBannerDismissed, setBiddingBannerDismissed] = useState(false);

  const otherPartyName = mode === "seller" ? offer.buyerName : offer.sellerName;
  const isSeller = mode === "seller";
  const other = isSeller ? "buyer" : "seller";

  const mapDbMessage = (m: any): TransactionAuditMessage => ({
    id: m.id,
    sender: m.sender_type,
    senderName: m.sender_name,
    text: m.text,
    timestamp: m.created_at,
    type: m.message_type,
    data: m.data,
  });

  const negotiationTypes = ["offer", "counter", "offer_counter", "accept"];
  const negotiationMsgs = messages.filter((m) => negotiationTypes.includes(m.type || ""));
  const lastNegotiationMsg = negotiationMsgs.length > 0 ? negotiationMsgs[negotiationMsgs.length - 1] : null;
  const lastActor = lastNegotiationMsg?.sender || (currentStatus === "pending" ? "buyer" : "seller");
  const me = isSeller ? "seller" : "buyer";
  const waitingForMe = lastActor === other;
  const waitingForThem = lastActor === me;
  const hasActiveNegotiation = currentStatus === "pending" || currentStatus === "countered";

  const liveAmountKobo = lastNegotiationMsg?.data?.amountKobo ?? serverOffer.counterAmountKobo ?? serverOffer.amountKobo ?? 0;

  useEffect(() => {
    if (!isOpen) return;

    const load = async () => {
      try {
        const res = await fetch(`/api/offers?id=${encodeURIComponent(offer.id)}`);
        if (res.ok) {
          const json = await res.json();
          if (json.success && json.offer) {
            const o = json.offer;
            setCurrentStatus(o.status);
            setServerOffer(o as Offer);
            setMessages((o.messages || []).map(mapDbMessage));
          }
        }
      } catch (e) {
        console.warn("Failed to refresh offer chat:", e);
      }
    };

    load();
    const interval = setInterval(load, 3000);

    // Check for higher bids on the same listing (bidding indicator)
    const checkForHigherBids = async () => {
      try {
        const supabase = createClient();
        const { data: otherOffers } = await supabase
          .from("offers")
          .select("id, amount_kobo, status, buyer_id")
          .eq("listing_id", offer.listingId)
          .neq("id", offer.id)
          .in("status", ["pending", "countered", "accepted", "escrow_funded", "in_collection"]);

        if (otherOffers && otherOffers.length > 0) {
          const myAmount = serverOffer.amountKobo ?? 0;
          const higher = otherOffers.filter((o: any) => Number(o.amount_kobo || 0) > myAmount);
          if (higher.length > 0 && !biddingBannerDismissed) {
            const maxHigher = Math.max(...higher.map((h: any) => Number(h.amount_kobo || 0)));
            setHigherBidAmount(maxHigher);
            setHasHigherBid(true);
          }
        }
      } catch (e) {
        console.warn("Failed to check for higher bids:", e);
      }
    };

    if (mode === "buyer") {
      checkForHigherBids();
    }

    // Realtime: status / amount changes on the offer
    const supabase = createClient();
    const offersChannel = supabase
      .channel(`offer-changes-${offer.id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "offers",
          filter: `id=eq.${offer.id}`,
        },
        (payload) => {
          const o = payload.new as any;
          setCurrentStatus(o.status);
          setServerOffer((prev) => ({ ...prev, amountKobo: o.amount_kobo, counterAmountKobo: o.counter_amount_kobo, status: o.status as Offer["status"] }));
        }
      )
      .subscribe();

    // Realtime: new audit messages
    const messagesChannel = supabase
      .channel(`offer-messages-${offer.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "offer_messages",
          filter: `offer_id=eq.${offer.id}`,
        },
        (payload) => {
          const m = payload.new as any;
          const newMsg: TransactionAuditMessage = {
            id: m.id,
            sender: m.sender_type,
            senderName: m.sender_name,
            text: m.text,
            timestamp: m.created_at,
            type: m.message_type,
            data: m.data,
          };
          setMessages((prev) => [...prev, newMsg]);
          // Refresh status/amount from the offer row embedded in payload if present
          setCurrentStatus((prevStatus) => prevStatus);
        }
      )
      .subscribe();

    return () => {
      clearInterval(interval);
      supabase.removeChannel(offersChannel);
      supabase.removeChannel(messagesChannel);
    };
  }, [isOpen, offer.id]);

  if (!isOpen) return null;

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (hasActiveNegotiation) return;
    if (!inputText.trim()) return;

    const newMsg: TransactionAuditMessage = {
      id: `msg-${Date.now()}`,
      sender: isSeller ? "seller" : "buyer",
      senderName: isSeller ? offer.sellerName : offer.buyerName,
      text: inputText.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      type: "message",
    };

    const updated = [...messages, newMsg];
    setMessages(updated);
    setInputText("");

    if (onUpdateOffer) {
      onUpdateOffer({
        ...offer,
        messages: updated,
      });
    }
  };

  // One-Tap Go Optimistic Actions: Instant UI reaction, background sync
  const [feedbackToast, setFeedbackToast] = useState<{ message: string; type: "success" | "info" } | null>(null);

  const showToast = (message: string, type: "success" | "info" = "success") => {
    setFeedbackToast({ message, type });
    setTimeout(() => setFeedbackToast(null), 3000);
  };

  const handleAcceptOffer = () => {
    const acceptedAmount = liveAmountKobo;
    setIsProcessing(true);
    // ONE-TAP GO: Update state immediately
    const systemMsg: TransactionAuditMessage = {
      id: `sys-${Date.now()}`,
      sender: "system",
      senderName: "Akube9ja Escrow Bot",
      text: `🤝 Offer of ${formatNaira(acceptedAmount)} ACCEPTED by ${isSeller ? "Seller " + offer.sellerName : "Buyer " + offer.buyerName}. ${isSeller ? "Buyer " + offer.buyerName + " has been notified to fund the protected settlement account." : "Seller " + offer.sellerName + " has been notified."}`,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      type: "accept",
      data: { amountKobo: acceptedAmount },
    };

    const updatedMsgs = [...messages, systemMsg];
    setMessages(updatedMsgs);
    setCurrentStatus("accepted");
    showToast("Offer accepted! Escrow payment requested from buyer.");

    if (onUpdateOffer) {
      onUpdateOffer({
        ...offer,
        status: "accepted",
        counterAmountKobo: acceptedAmount,
        amountKobo: acceptedAmount,
        messages: updatedMsgs,
      });
    }
    setIsProcessing(false);
  };

  const handleSendCounter = () => {
    const amount = parseInt(counterAmount.replace(/[^0-9]/g, ""), 10);
    if (!amount || amount <= 0) return;

    // ONE-TAP GO: Instant counter-offer append
    const amountKobo = amount * 100;
    const counterSender = isSeller ? "seller" : "buyer";
    const counterSenderName = isSeller ? offer.sellerName : offer.buyerName;
    const counterMsg: TransactionAuditMessage = {
      id: `counter-${Date.now()}`,
      sender: counterSender,
      senderName: counterSenderName,
      text: `Counter-offer proposed: ${formatNaira(amountKobo)}. Let me know if this works for you.`,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      type: "counter",
      data: { amountKobo },
    };

    const updatedMsgs = [...messages, counterMsg];
    setMessages(updatedMsgs);
    setCurrentStatus("countered");
    setShowCounterInput(false);
    setCounterAmount("");
    showToast(`Counter-offer of ${formatNaira(amountKobo)} sent!`, "info");

    if (onUpdateOffer) {
      onUpdateOffer({
        ...offer,
        status: "countered",
        counterAmountKobo: amountKobo,
        amountKobo: amountKobo,
        messages: updatedMsgs,
      });
    }
  };

  const handleCancelOffer = () => {
    const cancelMsg: TransactionAuditMessage = {
      id: `sys-${Date.now()}`,
      sender: "system",
      senderName: "Akube9ja Escrow Bot",
      text: "❌ This offer has been cancelled.",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      type: "text",
      data: {},
    };
    const updatedMsgs = [...messages, cancelMsg];
    setMessages(updatedMsgs);
    setCurrentStatus("cancelled");
    showToast("Offer cancelled.", "info");

    if (onUpdateOffer) {
      onUpdateOffer({
        ...offer,
        status: "cancelled",
        messages: updatedMsgs,
      });
    }
  };

  const handleFundEscrow = () => {
    // ONE-TAP GO: Instant escrow deposit
    const generatedOtp = "892104";
    const escrowMsg: TransactionAuditMessage = {
      id: `sys-escrow-${Date.now()}`,
      sender: "system",
      senderName: "Akube9ja Escrow Bot",
      text: `🔒 Payment Protection Confirmed: ${formatNaira(liveAmountKobo)} transferred from Buyer wallet into escrow custody. Seller physical address unlocked. Collection OTP issued to Buyer.`,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      type: "escrow_lock",
      data: {
        amountKobo: liveAmountKobo,
        otpCode: generatedOtp,
      },
    };

    const updatedMsgs = [...messages, escrowMsg];
    setMessages(updatedMsgs);
    setCurrentStatus("in_collection");
    showToast("Funds locked securely in protected custody!");

    if (onUpdateOffer) {
      onUpdateOffer({
        ...offer,
        status: "in_collection",
        otpCode: generatedOtp,
        messages: updatedMsgs,
      });
    }
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setOtpError("");

    const expectedOtp = serverOffer.otpCode || "892104";
    if (enteredOtp.trim() !== expectedOtp) {
      setOtpError(`Invalid OTP. Expected 6 digits from buyer.`);
      return;
    }

    // ONE-TAP GO: Instant verification & settlement
    const safeAmountKobo = serverOffer.amountKobo ?? 0;
    const netPayout = Math.round(safeAmountKobo * 0.9);
    const commission = safeAmountKobo - netPayout;

    const successMsg: TransactionAuditMessage = {
      id: `sys-success-${Date.now()}`,
      sender: "system",
      senderName: "Akube9ja Escrow Bot",
      text: `✅ 6-Digit Handshake OTP [${enteredOtp}] VERIFIED. Physical collection completed successfully! ${formatNaira(netPayout)} net payout has been credited to ${serverOffer.sellerName}'s wallet (${formatNaira(commission)} platform commission).`,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      type: "completed",
      data: {
        amountKobo: netPayout,
        otpCode: enteredOtp,
      },
    };

    const updatedMsgs = [...messages, successMsg];
    setMessages(updatedMsgs);
    setCurrentStatus("completed");
    setEnteredOtp("");
    showToast("Handshake OTP verified! Escrow payout released.");

    if (onUpdateOffer) {
      onUpdateOffer({
        ...offer,
        status: "completed",
        isOtpVerified: true,
        messages: updatedMsgs,
      });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3 sm:p-4 backdrop-blur-sm animate-in fade-in">
      <div className="relative flex flex-col w-full max-w-3xl h-[90vh] max-h-[820px] rounded-[22px] bg-white border border-[#e0e0e0] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#e0e0e0] bg-[#fafafc] px-5 sm:px-6 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={offer.listingImage}
              alt={offer.listingTitle}
              className="h-12 w-12 rounded-[12px] object-cover border border-[#e0e0e0] shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-medium uppercase tracking-wider text-brand-700 bg-brand-50 px-2.5 py-0.5 rounded-full border border-brand-200">
                  Transaction Audit Trail
                </span>
                <span className={`text-[10px] font-medium uppercase px-2.5 py-0.5 rounded-full border ${currentStatus === "completed"
                    ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                    : currentStatus === "in_collection"
                      ? "bg-amber-50 text-amber-900 border-amber-200"
                      : "bg-[#f5f5f7] text-stone-700 border-[#e0e0e0]"
                  }`}>
                  {currentStatus.replace("_", " ")}
                </span>
              </div>
              <h2 className="text-sm font-semibold text-[#1d1d1f] truncate mt-0.5">
                {offer.listingTitle}
              </h2>
              <p className="text-xs text-stone-500">
                {isSeller ? `Offer from Buyer: ${offer.buyerName}` : `Offered to Seller: ${offer.sellerName}`} • Listed value: {formatNaira(serverOffer.amountKobo)}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="h-8 w-8 rounded-full flex items-center justify-center bg-[#f5f5f7] text-stone-500 hover:text-[#1d1d1f] active:scale-[0.95] transition-all"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Address Privacy Alert Banner / Revealed Location */}
        {currentStatus === "in_collection" || currentStatus === "escrow_funded" ? (
          <div className="bg-emerald-50/70 border-b border-emerald-200 px-5 sm:px-6 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-emerald-900">
              <ShieldCheck className="h-4 w-4 text-emerald-700 shrink-0" />
              <span>
                <strong>Seller Handover Address (Unlocked):</strong>{" "}
                {offer.sellerAddress?.houseNumber || "Block 4, Flat B"},{" "}
                {offer.sellerAddress?.landmark ? `${offer.sellerAddress.landmark}, ` : "Behind Slot Tech Hub, "}
                {offer.sellerAddress?.area || "Ikeja"}, {offer.sellerAddress?.state || "Lagos"}
              </span>
            </div>
            <span className="text-[10px] bg-emerald-100 text-emerald-900 font-medium px-2.5 py-0.5 rounded-full border border-emerald-200 shrink-0 self-start sm:self-auto">
              Verified Location Unlocked
            </span>
          </div>
        ) : (
          <div className="bg-emerald-50/50 border-b border-emerald-100 px-5 sm:px-6 py-2 flex items-center justify-between text-[11px] text-emerald-900">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>
                <strong>Privacy Guard:</strong> Seller address remains concealed until funds are locked in escrow.
              </span>
            </div>
            <span className="text-[10px] text-emerald-700 font-medium shrink-0 hidden sm:inline">
              100% Protected Payment
            </span>
          </div>
        )}

        {/* Bidding Indicator Banner — shown to buyer when another offer is higher */}
        {mode === "buyer" && hasHigherBid && higherBidAmount !== null && !biddingBannerDismissed && (
          <div className="bg-amber-50 border-b border-amber-200 px-5 sm:px-6 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-amber-900">
              <ArrowUpRight className="h-4 w-4 text-amber-600 shrink-0" />
              <span>
                <strong>Higher Bid Detected</strong>{" "}
                <span className="font-mono text-amber-800">
                  Another buyer has offered {formatNaira(higherBidAmount)} for this item.
                </span>
              </span>
            </div>
            <div className="flex items-center gap-2 sm:flex-shrink-0">
              <button
                onClick={() => {
                  setBiddingBannerDismissed(true);
                  router.push("/dashboard/buy");
                }}
                className="inline-flex items-center gap-1 rounded-full bg-amber-600 px-3 py-1.5 text-[10px] font-medium text-white hover:bg-amber-700 active:scale-[0.95] transition-all shrink-0"
              >
                <ArrowRight className="h-3 w-3" />
                <span>View Dashboard</span>
              </button>
              <button
                onClick={() => setBiddingBannerDismissed(true)}
                className="text-[10px] text-amber-500 hover:text-amber-700 underline hover:underline shrink-0"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Non-blocking feedback toast for One-Tap Go */}
        {feedbackToast && (
          <div className={`px-5 py-2 text-xs font-medium text-center transition-all animate-in slide-in-from-top-2 ${feedbackToast.type === "success"
              ? "bg-emerald-600 text-white"
              : "bg-[#1d1d1f] text-white"
            }`}>
            {feedbackToast.message}
          </div>
        )}

        {/* Audit Trail Messages List */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 bg-[#f5f5f7]">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-2">
              <div className="h-12 w-12 rounded-full bg-white border border-[#e0e0e0] flex items-center justify-center text-stone-400">
                <Storefront weight="bold" className="h-6 w-6" />
              </div>
              <p className="text-xs font-semibold text-[#1d1d1f]">No messages in audit trail</p>
              <p className="text-[11px] text-stone-400">Type a message below to start the conversation.</p>
            </div>
          ) : (
            messages.map((msg) => {
              const isSystem = msg.sender === "system";
              const isMe = (isSeller && msg.sender === "seller") || (!isSeller && msg.sender === "buyer");

              if (isSystem) {
                const isCompleted = currentStatus === "completed";
                return (
                  <div
                    key={msg.id}
                    className="mx-auto max-w-xl rounded-[16px] border border-[#e0e0e0] bg-white p-4 text-center space-y-1 my-2"
                  >
                    <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-brand-700">
                      <Lock className="h-3.5 w-3.5 text-brand-600" />
                      <span>{msg.senderName}</span>
                      <span className="text-[10px] text-stone-400 font-normal">• {msg.timestamp}</span>
                    </div>
                    <p className="text-xs text-stone-700 leading-relaxed">
                      {msg.text}
                    </p>
                    {isCompleted && (
                      <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 border border-emerald-200">
                        <CheckCircle className="h-3 w-3 fill-emerald-700" />
                        <span>Collected</span>
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}
                >
                  <div className="flex items-center gap-1 text-[10px] text-stone-400 mb-1 px-1">
                    <span className="font-medium text-stone-600">{msg.senderName}</span>
                    <span>•</span>
                    <span>{msg.timestamp}</span>
                  </div>
                  <div
                    className={`max-w-[80%] rounded-[16px] px-4 py-2.5 text-xs leading-relaxed ${isMe
                        ? "bg-brand-600 text-white rounded-tr-[4px]"
                        : "bg-white text-[#1d1d1f] border border-[#e0e0e0] rounded-tl-[4px]"
                      }`}
                  >
                    {msg.text}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Transaction Flow Action Bar (Dependent on Status and Role) */}
        <div className="border-t border-[#e0e0e0] bg-white p-4 space-y-3">
          {/* BIDIRECTIONAL NEGOTIATION ACTION BAR */}
          {hasActiveNegotiation && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#fafafc] p-4 rounded-[18px] border border-[#e0e0e0]">
                {waitingForThem ? (
                    <div className="flex items-center justify-between w-full gap-3">
                      <div className="flex items-center gap-2 text-xs text-stone-600">
                        <Clock className="h-4 w-4 text-stone-400 shrink-0" />
                        <span>
                          Waiting for <strong>{otherPartyName}</strong> to review {currentStatus === "pending" ? "your offer" : "your counter-offer"}…
                        </span>
                      </div>
                      <button
                        onClick={handleCancelOffer}
                        className="rounded-full border border-rose-200 bg-white px-3.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 active:scale-[0.95] transition-all shrink-0"
                      >
                        Cancel Offer
                      </button>
                    </div>
                    ) : (
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between w-full gap-3">
                          <div>
                            <span className="text-xs font-semibold text-[#1d1d1f] block">
                              {currentStatus === "pending" ? "Pending Offer" : "Counter-offer"}: {formatNaira(liveAmountKobo)}
                            </span>
                            <span className="text-[11px] text-stone-500">
                              {currentStatus === "pending"
                                ? "Accept to request escrow deposit or propose a revised counter."
                                : "Accept this counter-offer, counter back, or decline."}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {!showCounterInput && (
                              <button
                                onClick={() => setShowCounterInput(true)}
                                className="rounded-full border border-[#d2d2d7] bg-white px-3.5 py-1.5 text-xs font-medium text-stone-700 hover:border-stone-400 active:scale-[0.95] transition-all"
                              >
                                Counter Back
                              </button>
                            )}
                            <button
                              disabled={isProcessing}
                              onClick={handleAcceptOffer}
                              className="rounded-full bg-brand-600 px-4 py-1.5 text-xs font-medium text-white hover:bg-brand-700 disabled:opacity-50 active:scale-[0.95] transition-all"
                            >
                              {isProcessing ? "Accepting..." : currentStatus === "pending" ? "Accept Offer" : "Accept Counter-offer"}
                            </button>
                            <button
                              onClick={handleCancelOffer}
                              className="rounded-full border border-rose-200 bg-white px-3.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 active:scale-[0.95] transition-all"
                            >
                              Decline
                            </button>
                          </div>
                        </div>
            )}
                      </div>
        )}

                      {/* COUNTER INPUT MODAL / DRAWER */}
                      {showCounterInput && (
                        <div className="flex items-center gap-2 bg-[#f5f5f7] p-3 rounded-[16px] border border-[#e0e0e0]">
                          <span className="text-xs font-medium text-stone-700">Counter ₦:</span>
                          <input
                            type="number"
                            placeholder="e.g. 1500000"
                            value={counterAmount}
                            onChange={(e) => setCounterAmount(e.target.value)}
                            className="flex-1 rounded-full border border-[#e0e0e0] bg-white px-3.5 py-1.5 text-xs text-[#1d1d1f] focus:outline-none focus:border-[#1d1d1f]"
                          />
                          <button
                            onClick={handleSendCounter}
                            className="rounded-full bg-[#1d1d1f] px-4 py-1.5 text-xs font-medium text-white hover:bg-black active:scale-[0.95] transition-all"
                          >
                            Send Counter
                          </button>
                        </div>
                      )}

                      {/* BUYER ACTIONS TO FUND ESCROW */}
                      {!isSeller && currentStatus === "accepted" && (
                        <div className="flex items-center justify-between bg-brand-50/60 p-3.5 rounded-[16px] border border-brand-200">
                          <div>
                            <span className="text-xs font-semibold text-brand-950 block">
                              Offer Accepted: {formatNaira(liveAmountKobo)}
                            </span>
                            <span className="text-[11px] text-brand-700">
                              Lock payment in escrow to release physical inspection details.
                            </span>
                          </div>
                          <button
                            disabled={isProcessing}
                            onClick={handleFundEscrow}
                            className="flex items-center gap-2 rounded-full bg-brand-600 px-4 py-2 text-xs font-medium text-white hover:bg-brand-700 active:scale-[0.95] transition-all"
                          >
                            <Lock className="h-3.5 w-3.5" />
                            <span>{isProcessing ? "Funding..." : "Lock in Escrow"}</span>
                          </button>
                        </div>
                      )}

                      {/* COLLECTION TERMINAL LINK — escrow locked, OTP handled on collection page only */}
                      {(currentStatus === "in_collection" || currentStatus === "escrow_funded") && (
                        <div className="bg-amber-50/70 border border-amber-200 rounded-[16px] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-1.5 text-xs font-medium text-amber-900">
                              <Lock className="h-4 w-4 text-amber-600" />
                              <span>Payment locked in escrow — proceed to physical handover.</span>
                            </div>
                            <span className="text-[11px] text-amber-700 block mt-0.5">
                              Open the Collection Terminal to reveal OTP (buyer) or verify OTP (seller).
                            </span>
                          </div>
                          <Link
                            href={`/collection?offer=${offer.id}`}
                            className="inline-flex items-center gap-2 rounded-full bg-amber-600 px-4 py-2 text-xs font-medium text-white hover:bg-amber-700 active:scale-[0.95] transition-all shrink-0"
                          >
                            <ArrowRight className="h-3 w-3" />
                            <span>Open Collection Terminal</span>
                          </Link>
                        </div>
                      )}

                      {/* CHAT INPUT BAR — unlocked only after negotiation is finalized */}
                      {hasActiveNegotiation ? (
                          <div className="flex items-center gap-2.5 rounded-[16px] bg-[#fafafc] border border-[#e0e0e0] px-4 py-3 text-xs text-stone-600">
                            <Lock className="h-4 w-4 text-amber-600 shrink-0" />
                            <span>
                              <strong>Negotiation in Progress:</strong> Chat messaging unlocks after an offer is accepted and funds are protected in escrow to safeguard against off-platform fraud. Use the action buttons above to negotiate.
                            </span>
                          </div>
                          ) : (
                          <form onSubmit={handleSendMessage} className="flex items-center gap-2">
                            <input
                              type="text"
                              placeholder={`Message ${otherPartyName}...`}
                              value={inputText}
                              onChange={(e) => setInputText(e.target.value)}
                              className="flex-1 rounded-full border border-[#e0e0e0] bg-[#fafafc] px-4 py-2.5 text-xs text-[#1d1d1f] focus:bg-white focus:border-[#1d1d1f] focus:outline-none transition-colors"
                            />
                            <button
                              type="submit"
                              disabled={!inputText.trim()}
                              className="h-9 w-9 rounded-full bg-brand-600 flex items-center justify-center text-white hover:bg-brand-700 disabled:opacity-30 active:scale-[0.95] transition-all shrink-0"
                            >
                              <PaperPlaneTilt weight="bold" className="h-4 w-4" />
                            </button>
                          </form>
          )}
                        </div>
      </div>
                  </div>
                );
}

