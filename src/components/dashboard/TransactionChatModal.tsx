"use client";

import { useState, useEffect, useCallback } from "react";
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
  ArrowUpRight,
  Flag,
} from "@phosphor-icons/react";
import { Offer, TransactionAuditMessage } from "@/lib/types";
import { formatNaira } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { mapDbOfferToType } from "@/lib/supabase/data";
import { useAuth } from "@/context/AuthContext";
import { CancellationReasonModal } from "@/components/dashboard/CancellationReasonModal";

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
  const { user } = useAuth();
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
  const [feedbackToast, setFeedbackToast] = useState<{ message: string; type: "success" | "info" } | null>(null);
  const [showCancellationModal, setShowCancellationModal] = useState(false);
  const [cancellationLoading, setCancellationLoading] = useState(false);

  const otherPartyName = mode === "seller" ? (offer.buyerName || serverOffer.buyerName || "Buyer") : (offer.sellerName || serverOffer.sellerName || "Seller");
  const isSeller = mode === "seller";
  const other = isSeller ? "buyer" : "seller";

  // Derive the acting userId: prefer serverOffer fields to be robust
  const actingUserId = isSeller ? (serverOffer.sellerId || offer.sellerId) : (serverOffer.buyerId || offer.buyerId);

  // Central PATCH helper — all negotiation actions call this directly
  const patchOffer = async (payload: Record<string, any>) => {
    const res = await fetch("/api/offers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: offer.id,
        userId: actingUserId,
        ...payload,
      }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || "Failed to update offer");
    }
    return res.json();
  };

  // Reload offer from server and merge into local state
  const reloadFromServer = async () => {
    try {
      const res = await fetch(`/api/offers?id=${encodeURIComponent(offer.id)}`);
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.offer) {
          const mapped = mapDbOfferToType(json.offer);
          setCurrentStatus(mapped.status);
          setServerOffer(mapped);
          if (mapped.messages && mapped.messages.length > 0) {
            setMessages(mapped.messages);
          }
          return mapped;
        }
      }
    } catch (e) {
      console.warn("Failed to reload offer:", e);
    }
    return null;
  };

  const mapDbMessage = (m: any): TransactionAuditMessage => ({
    id: m.id,
    sender: m.sender_type || m.sender,
    senderName: m.sender_name || m.senderName,
    text: m.text,
    timestamp: m.created_at || m.timestamp,
    type: m.message_type || m.type,
    data: m.data,
  });

  const getPersonalizedMessageText = (msg: TransactionAuditMessage): { title?: string; body: string; icon?: "lock" | "handshake" | "shield" | "check" | "x" } => {
    const isMe = (isSeller && msg.sender === "seller") || (!isSeller && msg.sender === "buyer");
    const amount = msg.data?.amountKobo || msg.data?.amount_kobo || liveAmountKobo;
    const formattedAmount = formatNaira(amount);

    if (msg.type === "accept") {
      const acceptedBySeller =
        msg.data?.acceptedByRole === "seller" ||
        msg.text.toLowerCase().includes("accepted by seller");

      if (acceptedBySeller) {
        if (isSeller) {
          return {
            title: "Offer Accepted",
            body: `You accepted ${otherPartyName}'s offer of ${formattedAmount}. Buyer has been prompted to fund escrow custody.`,
            icon: "handshake",
          };
        } else {
          return {
            title: "Offer Accepted",
            body: `${otherPartyName} accepted your offer of ${formattedAmount}! Tap below to fund escrow and secure your item.`,
            icon: "handshake",
          };
        }
      } else {
        // Accepted by buyer
        if (!isSeller) {
          return {
            title: "Counter-offer Accepted",
            body: `You accepted ${otherPartyName}'s counter-offer of ${formattedAmount}. Please proceed to lock funds in escrow to unlock pickup.`,
            icon: "handshake",
          };
        } else {
          return {
            title: "Counter-offer Accepted",
            body: `${otherPartyName} accepted your counter-offer of ${formattedAmount}. Awaiting escrow deposit from buyer.`,
            icon: "handshake",
          };
        }
      }
    }

    if (msg.type === "offer" || msg.type === "counter" || msg.type === "offer_counter") {
      const isCounter = msg.type !== "offer" || msg.text.toLowerCase().includes("counter");
      const label = isCounter ? "counter-offer" : "initial offer";
      if (isMe) {
        return {
          title: isCounter ? "Counter-offer Sent" : "Offer Submitted",
          body: `You proposed a ${label} of ${formattedAmount}.`,
          icon: "handshake",
        };
      } else {
        return {
          title: isCounter ? "Counter-offer Received" : "New Offer Received",
          body: `${otherPartyName} proposed a ${label} of ${formattedAmount}.`,
          icon: "handshake",
        };
      }
    }

    if (msg.type === "escrow_lock") {
      if (!isSeller) {
        return {
          title: "Payment Secured in Escrow",
          body: `You locked ${formattedAmount} in escrow custody. Seller's physical collection address is now unlocked.`,
          icon: "shield",
        };
      } else {
        return {
          title: "Escrow Funded",
          body: `${otherPartyName} locked ${formattedAmount} in escrow custody. Physical collection address has been shared — prepare item for handover.`,
          icon: "shield",
        };
      }
    }

    if (msg.type === "completed") {
      if (isSeller) {
        const netPayout = msg.data?.amountKobo ? formatNaira(msg.data.amountKobo) : formattedAmount;
        return {
          title: "Transaction Completed",
          body: `Handshake OTP verified! Physical handover completed successfully. Your payout of ${netPayout} has been credited to your wallet.`,
          icon: "check",
        };
      } else {
        return {
          title: "Transaction Completed",
          body: `Handshake OTP verified! Physical handover completed successfully. Thank you for using Akube9ja Escrow.`,
          icon: "check",
        };
      }
    }

    if (msg.text.includes("cancelled") || msg.text.includes("❌")) {
      const cancelledByMe =
        (isSeller && (msg.data?.cancelledByRole === "seller" || msg.text.includes("Seller"))) ||
        (!isSeller && (msg.data?.cancelledByRole === "buyer" || msg.text.includes("Buyer")));
      return {
        title: "Offer Cancelled",
        body: cancelledByMe ? "You cancelled this negotiation." : `${otherPartyName} cancelled this negotiation.`,
        icon: "x",
      };
    }

    return { body: msg.text };
  };

  const negotiationTypes = ["offer", "counter", "offer_counter", "accept"];
  const negotiationMsgs = messages.filter((m) => negotiationTypes.includes(m.type || ""));
  const lastNegotiationMsg = negotiationMsgs.length > 0 ? negotiationMsgs[negotiationMsgs.length - 1] : null;
  const lastActor = lastNegotiationMsg?.sender || (currentStatus === "pending" ? "buyer" : "seller");
  const me = isSeller ? "seller" : "buyer";
  const waitingForMe = lastActor === other;
  const waitingForThem = lastActor === me;
  const hasActiveNegotiation = currentStatus === "pending" || currentStatus === "countered";

  const msgAmount = lastNegotiationMsg?.data?.amountKobo ?? lastNegotiationMsg?.data?.amount_kobo;
  const liveAmountKobo =
    (typeof msgAmount === "number" && msgAmount > 0 ? msgAmount : null) ??
    (serverOffer.counterAmountKobo && serverOffer.counterAmountKobo > 0 ? serverOffer.counterAmountKobo : null) ??
    ((serverOffer as any).counter_amount_kobo && (serverOffer as any).counter_amount_kobo > 0 ? (serverOffer as any).counter_amount_kobo : null) ??
    (serverOffer.amountKobo && serverOffer.amountKobo > 0 ? serverOffer.amountKobo : null) ??
    ((serverOffer as any).amount_kobo && (serverOffer as any).amount_kobo > 0 ? (serverOffer as any).amount_kobo : null) ??
    (offer.counterAmountKobo && offer.counterAmountKobo > 0 ? offer.counterAmountKobo : null) ??
    (offer.amountKobo && offer.amountKobo > 0 ? offer.amountKobo : null) ??
    ((offer as any).amount_kobo && (offer as any).amount_kobo > 0 ? (offer as any).amount_kobo : null) ??
    0;

  useEffect(() => {
    if (!isOpen) return;

    const load = async () => {
      try {
        const res = await fetch(`/api/offers?id=${encodeURIComponent(offer.id)}`);
        if (res.ok) {
          const json = await res.json();
          if (json.success && json.offer) {
            const mapped = mapDbOfferToType(json.offer);
            setCurrentStatus(mapped.status);
            setServerOffer(mapped);
            if (mapped.messages && mapped.messages.length > 0) {
              setMessages(mapped.messages);
            }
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
          const mapped = mapDbOfferToType(o);
          setCurrentStatus(mapped.status);
          setServerOffer((prev) => ({ ...prev, ...mapped }));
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

  const showToast = (message: string, type: "success" | "info" = "success") => {
    setFeedbackToast({ message, type });
    setTimeout(() => setFeedbackToast(null), 3000);
  };

  if (!isOpen) return null;

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (hasActiveNegotiation) return;
    if (!inputText.trim()) return;

    const newMsg: TransactionAuditMessage = {
      id: `msg-${Date.now()}`,
      sender: isSeller ? "seller" : "buyer",
      senderName: isSeller ? (serverOffer.sellerName || offer.sellerName) : (serverOffer.buyerName || offer.buyerName),
      text: inputText.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      type: "text",
    };

    const updated = [...messages, newMsg];
    setMessages(updated);
    setInputText("");

    // Persist to DB via PATCH
    patchOffer({
      status: currentStatus,
      messages: [newMsg],
    }).catch((err) => console.warn("Failed to persist chat message:", err));
  };

  const handleAcceptOffer = async () => {
    const acceptedAmount = liveAmountKobo;
    setIsProcessing(true);
    // ONE-TAP GO: Update state immediately
    const acceptedByRole = isSeller ? "seller" : "buyer";
    const acceptedByName = isSeller ? (serverOffer.sellerName || offer.sellerName) : (serverOffer.buyerName || offer.buyerName);
    const systemMsg: TransactionAuditMessage = {
      id: `sys-${Date.now()}`,
      sender: "system",
      senderName: "Akube9ja Settlement",
      text: `🤝 Offer of ${formatNaira(acceptedAmount)} ACCEPTED by ${isSeller ? "Seller " + (offer.sellerName || "Seller") : "Buyer " + (offer.buyerName || "Buyer")}.`,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      type: "accept",
      data: {
        amountKobo: acceptedAmount,
        acceptedByRole,
        acceptedByName,
      },
    };

    const updatedMsgs = [...messages, systemMsg];
    setMessages(updatedMsgs);
    setCurrentStatus("accepted");
    showToast(isSeller ? "Offer accepted! Buyer prompted to fund escrow." : "Counter-offer accepted! Lock funds in escrow below.");

    try {
      await patchOffer({
        status: "accepted",
        counterAmountKobo: acceptedAmount,
        messages: [systemMsg],
      });
      // Reload from server to get the definitive state
      await reloadFromServer();
    } catch (err: any) {
      console.error("Accept offer failed:", err);
      showToast("Failed to save acceptance. Please try again.", "info");
      // Revert optimistic update on failure
      setCurrentStatus(serverOffer.status);
      setMessages(messages);
    } finally {
      setIsProcessing(false);
    }

    if (onUpdateOffer) {
      onUpdateOffer({
        ...serverOffer,
        status: "accepted",
        counterAmountKobo: acceptedAmount,
        amountKobo: acceptedAmount,
        messages: updatedMsgs,
      });
    }
  };

  const handleSendCounter = async () => {
    const amount = parseInt(counterAmount.replace(/[^0-9]/g, ""), 10);
    if (!amount || amount <= 0) return;

    // ONE-TAP GO: Instant counter-offer append
    const amountKobo = amount * 100;
    const counterSender = isSeller ? "seller" : "buyer";
    const counterSenderName = isSeller ? (serverOffer.sellerName || offer.sellerName) : (serverOffer.buyerName || offer.buyerName);
    const counterMsg: TransactionAuditMessage = {
      id: `counter-${Date.now()}`,
      sender: counterSender,
      senderName: counterSenderName,
      text: `Counter-offer proposed: ${formatNaira(amountKobo)}. Let me know if this works for you.`,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      type: "offer_counter",
      data: { amountKobo },
    };

    const updatedMsgs = [...messages, counterMsg];
    setMessages(updatedMsgs);
    setCurrentStatus("countered");
    setShowCounterInput(false);
    setCounterAmount("");
    showToast(`Counter-offer of ${formatNaira(amountKobo)} sent!`, "info");

    try {
      await patchOffer({
        status: "countered",
        counterAmountKobo: amountKobo,
        messages: [counterMsg],
      });
      await reloadFromServer();
    } catch (err: any) {
      console.error("Counter-offer failed:", err);
      showToast("Failed to send counter-offer. Please try again.", "info");
      // Revert
      setCurrentStatus(serverOffer.status);
      setMessages(messages);
      return;
    }

    if (onUpdateOffer) {
      onUpdateOffer({
        ...serverOffer,
        status: "countered",
        counterAmountKobo: amountKobo,
        amountKobo: amountKobo,
        messages: updatedMsgs,
      });
    }
  };

  const handleCancelOffer = async () => {
    const cancelMsg: TransactionAuditMessage = {
      id: `sys-${Date.now()}`,
      sender: "system",
      senderName: "Akube9ja Settlement",
      text: `❌ Negotiation cancelled by ${isSeller ? "Seller " + (serverOffer.sellerName || offer.sellerName) : "Buyer " + (serverOffer.buyerName || offer.buyerName)}.`,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      type: "text",
      data: {
        cancelledByRole: isSeller ? "seller" : "buyer",
      },
    };
    const updatedMsgs = [...messages, cancelMsg];
    setMessages(updatedMsgs);
    setCurrentStatus("cancelled");
    showToast("Offer cancelled.", "info");

    try {
      await patchOffer({
        status: "cancelled",
        messages: [cancelMsg],
      });
      await reloadFromServer();
    } catch (err: any) {
      console.error("Cancel offer failed:", err);
      showToast("Failed to cancel offer. Please try again.", "info");
      setCurrentStatus(serverOffer.status);
      setMessages(messages);
      return;
    }

    if (onUpdateOffer) {
      onUpdateOffer({
        ...serverOffer,
        status: "cancelled",
        messages: updatedMsgs,
      });
    }
  };

  const handleCancelInspection = async (reason: string, category: string) => {
    setCancellationLoading(true);
    try {
      await patchOffer({
        status: "cancelled",
        cancellationReason: `${category}: ${reason}`,
        messages: [
          {
            id: `sys-cancel-${Date.now()}`,
            sender: "buyer",
            senderName: serverOffer.buyerName || offer.buyerName || "Buyer",
            text: `❌ Buyer cancelled after inspection. Reason: ${category.replace(/_/g, " ")} — ${reason}`,
            timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            type: "text",
            data: { cancelledByRole: "buyer", cancellationReason: reason, category },
          },
        ],
      });
      setCurrentStatus("cancelled");
      setShowCancellationModal(false);
      showToast("Order cancelled. Escrow funds are being refunded.", "info");
      await reloadFromServer();
      if (onUpdateOffer) {
        onUpdateOffer({ ...serverOffer, status: "cancelled" });
      }
    } catch (err: any) {
      console.error("Inspection cancellation failed:", err);
      showToast("Failed to cancel order. Please try again.", "info");
    } finally {
      setCancellationLoading(false);
    }
  };

  const handleFundEscrow = async () => {
    setIsProcessing(true);
    // ONE-TAP GO: Instant escrow deposit
    const generatedOtp = Math.floor(100000 + Math.random() * 900000).toString();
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

    try {
      await patchOffer({
        status: "in_collection",
        generateOtp: true,
        messages: [escrowMsg],
      });
      const refreshed = await reloadFromServer();
      if (onUpdateOffer) {
        onUpdateOffer({
          ...serverOffer,
          status: "in_collection",
          otpCode: refreshed?.otpCode || generatedOtp,
          messages: updatedMsgs,
        });
      }
    } catch (err: any) {
      console.error("Fund escrow failed:", err);
      showToast("Failed to lock funds. Please try again.", "info");
      setCurrentStatus(serverOffer.status);
      setMessages(messages);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setOtpError("");

    const expectedOtp = serverOffer.otpCode || "";
    if (enteredOtp.trim() !== expectedOtp) {
      setOtpError(`Invalid OTP. Expected 6 digits from buyer.`);
      return;
    }

    setIsProcessing(true);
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

    try {
      await patchOffer({
        status: "completed",
        otpCode: enteredOtp,
        isOtpVerified: true,
        messages: [successMsg],
      });
      await reloadFromServer();
    } catch (err: any) {
      console.error("OTP verification failed:", err);
      showToast("Failed to verify OTP. Please try again.", "info");
      setCurrentStatus(serverOffer.status);
      setMessages(messages);
    } finally {
      setIsProcessing(false);
    }

    if (onUpdateOffer) {
      onUpdateOffer({
        ...serverOffer,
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
                {isSeller ? `Offer from Buyer: ${offer.buyerName || serverOffer.buyerName}` : `Offered to Seller: ${offer.sellerName || serverOffer.sellerName}`} • Listed value: {formatNaira(serverOffer.originalPriceKobo || (serverOffer as any).original_price_kobo || offer.originalPriceKobo || (offer as any).original_price_kobo || liveAmountKobo)}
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
              const isSystemMilestone =
                msg.sender === "system" ||
                ["accept", "escrow_lock", "completed", "offer_counter", "counter", "offer"].includes(msg.type || "");
              const isMe = (isSeller && msg.sender === "seller") || (!isSeller && msg.sender === "buyer");
              const personalized = getPersonalizedMessageText(msg);

              if (isSystemMilestone) {
                const isCompleted = currentStatus === "completed" || msg.type === "completed";
                return (
                  <div
                    key={msg.id}
                    className="mx-auto max-w-xl rounded-[18px] border border-[#e0e0e0] bg-white p-4 text-center space-y-1.5 my-2 shadow-[0_1px_3px_rgba(0,0,0,0.02)]"
                  >
                    <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-brand-700">
                      {personalized.icon === "shield" ? (
                        <ShieldCheck className="h-4 w-4 text-emerald-600" />
                      ) : personalized.icon === "check" ? (
                        <CheckCircle className="h-4 w-4 text-emerald-600" />
                      ) : personalized.icon === "x" ? (
                        <WarningCircle className="h-4 w-4 text-rose-500" />
                      ) : (
                        <Lock className="h-3.5 w-3.5 text-brand-600" />
                      )}
                      <span>{personalized.title || msg.senderName}</span>
                      <span className="text-[10px] text-stone-400 font-normal">• {msg.timestamp}</span>
                    </div>
                    <p className="text-xs text-stone-700 leading-relaxed font-normal">
                      {personalized.body}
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
                    <span className="font-medium text-stone-600">{isMe ? "You" : (otherPartyName || msg.senderName)}</span>
                    <span>•</span>
                    <span>{msg.timestamp}</span>
                  </div>
                  <div
                    className={`max-w-[80%] rounded-[18px] px-4 py-2.5 text-xs leading-relaxed ${isMe
                        ? "bg-brand-600 text-white rounded-tr-[4px]"
                        : "bg-white text-[#1d1d1f] border border-[#e0e0e0] rounded-tl-[4px]"
                      }`}
                  >
                    {personalized.body}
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
                          {!isSeller && (
                            <button
                              onClick={() => setShowCancellationModal(true)}
                              className="inline-flex items-center gap-2 rounded-full border border-rose-200 bg-white px-4 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 active:scale-[0.95] transition-all shrink-0"
                            >
                              <Flag className="h-3 w-3" />
                              <span>Not Satisfied? Cancel Order</span>
                            </button>
                          )}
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
                  
                  {/* Cancellation Reason Modal overlay */}
                  {showCancellationModal && (
                    <CancellationReasonModal
                      isOpen={showCancellationModal}
                      onClose={() => setShowCancellationModal(false)}
                      onCancel={handleCancelInspection}
                      offerTitle={offer.listingTitle}
                    />
                  )}
                </div>
              );
            }

