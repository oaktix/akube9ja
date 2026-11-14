"use client";

import { useState } from "react";
import Link from "next/link";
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
  ShieldWarning 
} from "@phosphor-icons/react";
import { Offer, TransactionAuditMessage } from "@/lib/types";
import { formatNaira } from "@/lib/utils";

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
  const [messages, setMessages] = useState<TransactionAuditMessage[]>(offer.messages || []);
  const [inputText, setInputText] = useState("");
  const [currentStatus, setCurrentStatus] = useState(offer.status);
  const [counterAmount, setCounterAmount] = useState("");
  const [showCounterInput, setShowCounterInput] = useState(false);
  const [enteredOtp, setEnteredOtp] = useState("");
  const [otpError, setOtpError] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  if (!isOpen) return null;

  const otherPartyName = mode === "seller" ? offer.buyerName : offer.sellerName;
  const isSeller = mode === "seller";

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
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
    // ONE-TAP GO: Update state immediately
    const systemMsg: TransactionAuditMessage = {
      id: `sys-${Date.now()}`,
      sender: "system",
      senderName: "Akube9ja Escrow Bot",
      text: `🤝 Offer of ${formatNaira(offer.amountKobo)} ACCEPTED by Seller ${offer.sellerName}. Buyer ${offer.buyerName} has been notified to fund the protected settlement account.`,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      type: "accept",
      data: { amountKobo: offer.amountKobo },
    };

    const updatedMsgs = [...messages, systemMsg];
    setMessages(updatedMsgs);
    setCurrentStatus("accepted");
    showToast("Offer accepted! Escrow payment requested from buyer.");

    if (onUpdateOffer) {
      onUpdateOffer({
        ...offer,
        status: "accepted",
        messages: updatedMsgs,
      });
    }
  };

  const handleSendCounter = () => {
    const amount = parseInt(counterAmount.replace(/[^0-9]/g, ""), 10);
    if (!amount || amount <= 0) return;

    // ONE-TAP GO: Instant counter-offer append
    const amountKobo = amount * 100;
    const counterMsg: TransactionAuditMessage = {
      id: `counter-${Date.now()}`,
      sender: "seller",
      senderName: offer.sellerName,
      text: `Counter-offer proposed: ${formatNaira(amountKobo)}. Let me know if this works for you.`,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      type: "counter",
      data: { amountKobo },
    };

    const updatedMsgs = [...messages, counterMsg];
    setMessages(updatedMsgs);
    setCurrentStatus("countered");
    setShowCounterInput(false);
    showToast(`Counter-offer of ${formatNaira(amountKobo)} sent!`, "info");

    if (onUpdateOffer) {
      onUpdateOffer({
        ...offer,
        status: "countered",
        counterAmountKobo: amountKobo,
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
      text: `🔒 Payment Protection Confirmed: ${formatNaira(offer.amountKobo)} transferred from Buyer wallet into escrow custody. Seller physical address unlocked. Collection OTP issued to Buyer.`,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      type: "escrow_lock",
      data: {
        amountKobo: offer.amountKobo,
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

    const expectedOtp = offer.otpCode || "892104";
    if (enteredOtp.trim() !== expectedOtp) {
      setOtpError(`Invalid OTP. Expected 6 digits from buyer.`);
      return;
    }

    // ONE-TAP GO: Instant verification & settlement
    const netPayout = Math.round(offer.amountKobo * 0.9);
    const commission = offer.amountKobo - netPayout;

    const successMsg: TransactionAuditMessage = {
      id: `sys-success-${Date.now()}`,
      sender: "system",
      senderName: "Akube9ja Escrow Bot",
      text: `✅ 6-Digit Handshake OTP [${enteredOtp}] VERIFIED. Physical collection completed successfully! ${formatNaira(netPayout)} net payout has been credited to ${offer.sellerName}'s wallet (${formatNaira(commission)} platform commission).`,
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/60 p-3 sm:p-4 backdrop-blur-sm animate-in fade-in">
      <div className="relative flex flex-col w-full max-w-3xl h-[90vh] max-h-[820px] rounded-3xl bg-white shadow-2xl border border-stone-200 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-200 bg-stone-50 px-5 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={offer.listingImage}
              alt={offer.listingTitle}
              className="h-12 w-12 rounded-xl object-cover border border-stone-200 shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-brand-700 bg-brand-50 px-2 py-0.5 rounded-md border border-brand-200">
                  Transaction Audit Trail
                </span>
                <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-md ${
                  currentStatus === "completed"
                    ? "bg-emerald-100 text-emerald-800"
                    : currentStatus === "in_collection"
                    ? "bg-amber-100 text-amber-800"
                    : "bg-blue-100 text-blue-800"
                }`}>
                  {currentStatus.replace("_", " ")}
                </span>
              </div>
              <h2 className="text-sm font-black text-stone-900 truncate mt-0.5">
                {offer.listingTitle}
              </h2>
              <p className="text-xs text-stone-500">
                {isSeller ? `Offer from Buyer: ${offer.buyerName}` : `Offered to Seller: ${offer.sellerName}`} • Listed value: {formatNaira(offer.amountKobo)}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="rounded-full p-2 text-stone-400 hover:bg-stone-200 hover:text-stone-700 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Address Privacy Alert Banner / Revealed Location */}
        {currentStatus === "in_collection" || currentStatus === "escrow_funded" ? (
          <div className="bg-emerald-50 border-b border-emerald-200 px-5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-emerald-900">
              <ShieldCheck className="h-4 w-4 text-emerald-700 shrink-0" />
              <span>
                <strong>Seller Handover Address (Unlocked):</strong>{" "}
                {offer.sellerAddress?.houseNumber || "Block 4, Flat B"},{" "}
                {offer.sellerAddress?.landmark ? `${offer.sellerAddress.landmark}, ` : "Behind Slot Tech Hub, "}
                {offer.sellerAddress?.area || "Ikeja"}, {offer.sellerAddress?.state || "Lagos"}
              </span>
            </div>
            <span className="text-[10px] bg-emerald-200/80 text-emerald-900 font-bold px-2 py-0.5 rounded shrink-0 self-start sm:self-auto">
              Verified Location Unlocked
            </span>
          </div>
        ) : (
          <div className="bg-emerald-50/80 border-b border-emerald-100 px-5 py-2 flex items-center justify-between text-[11px] text-emerald-900">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>
                <strong>Privacy Guard:</strong> Seller&apos;s physical address is hidden until payment is locked in escrow.
              </span>
            </div>
            <span className="font-mono text-[10px] text-emerald-700 font-bold shrink-0 hidden sm:inline">
              100% Protected Payment
            </span>
          </div>
        )}

        {/* Non-blocking feedback toast for One-Tap Go */}
        {feedbackToast && (
          <div className={`px-5 py-2 text-xs font-bold text-center transition-all animate-in slide-in-from-top-2 ${
            feedbackToast.type === "success"
              ? "bg-emerald-600 text-white"
              : "bg-stone-900 text-white"
          }`}>
            {feedbackToast.message}
          </div>
        )}

        {/* Audit Trail Messages List */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-[#F8F9FA]">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-2">
              <div className="h-12 w-12 rounded-2xl bg-stone-100 flex items-center justify-center text-stone-400">
                <Storefront weight="bold" className="h-6 w-6" />
              </div>
              <p className="text-xs font-bold text-stone-700">No messages in audit trail</p>
              <p className="text-[11px] text-stone-400">Type a message below to start the conversation.</p>
            </div>
          ) : (
            messages.map((msg) => {
            const isSystem = msg.sender === "system";
            const isMe = (isSeller && msg.sender === "seller") || (!isSeller && msg.sender === "buyer");

            if (isSystem) {
              return (
                <div
                  key={msg.id}
                  className="mx-auto max-w-xl rounded-2xl border border-stone-200 bg-white p-3.5 shadow-xs text-center space-y-1 my-2"
                >
                  <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-brand-800">
                    <Lock className="h-3.5 w-3.5 text-brand-700" />
                    <span>{msg.senderName}</span>
                    <span className="text-[10px] text-stone-400 font-normal">• {msg.timestamp}</span>
                  </div>
                  <p className="text-xs text-stone-700 leading-relaxed font-medium">
                    {msg.text}
                  </p>
                  {msg.data?.otpCode && !isSeller && (
                    <div className="mt-2 inline-block rounded-xl bg-brand-900 px-4 py-2 text-white font-mono text-base font-black tracking-widest">
                      {msg.data.otpCode}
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
                  <span className="font-bold text-stone-600">{msg.senderName}</span>
                  <span>•</span>
                  <span>{msg.timestamp}</span>
                </div>
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-3 text-xs leading-relaxed shadow-xs ${
                    isMe
                      ? "bg-brand-700 text-white rounded-tr-xs"
                      : "bg-white text-stone-900 border border-stone-200 rounded-tl-xs"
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
        <div className="border-t border-stone-200 bg-white p-4 space-y-3">
          {/* SELLER ACTIONS FOR PENDING OFFER */}
          {isSeller && currentStatus === "pending" && (
            <div className="flex flex-wrap items-center justify-between gap-3 bg-stone-50 p-3 rounded-2xl border border-stone-200">
              <div>
                <span className="text-xs font-bold text-stone-900 block">
                  Pending Offer: {formatNaira(offer.amountKobo)}
                </span>
                <span className="text-[11px] text-stone-500">
                  Accept to request buyer escrow deposit or suggest a counter-offer.
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowCounterInput(!showCounterInput)}
                  className="rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-bold text-stone-700 hover:bg-stone-50"
                >
                  Counter Offer
                </button>
                <button
                  disabled={isProcessing}
                  onClick={handleAcceptOffer}
                  className="rounded-xl bg-brand-700 px-4 py-1.5 text-xs font-bold text-white hover:bg-brand-800 shadow-sm"
                >
                  {isProcessing ? "Accepting..." : "Accept Offer"}
                </button>
              </div>
            </div>
          )}

          {/* COUNTER INPUT MODAL / DRAWER */}
          {showCounterInput && (
            <div className="flex items-center gap-2 bg-stone-100 p-3 rounded-2xl border border-stone-200">
              <span className="text-xs font-bold text-stone-700">Counter ₦:</span>
              <input
                type="number"
                placeholder="e.g. 1500000"
                value={counterAmount}
                onChange={(e) => setCounterAmount(e.target.value)}
                className="flex-1 rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs text-stone-900 focus:outline-none focus:border-brand-700"
              />
              <button
                onClick={handleSendCounter}
                className="rounded-xl bg-stone-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-black"
              >
                Send Counter
              </button>
            </div>
          )}

          {/* BUYER ACTIONS TO FUND ESCROW */}
          {!isSeller && (currentStatus === "accepted" || currentStatus === "countered") && (
            <div className="flex items-center justify-between bg-brand-50 p-3.5 rounded-2xl border border-brand-200">
              <div>
                <span className="text-xs font-black text-brand-950 block">
                  Offer Accepted: {formatNaira(offer.counterAmountKobo || offer.amountKobo)}
                </span>
                <span className="text-[11px] text-brand-700">
                  Deposit funds into protected custody to unlock physical inspection &amp; OTP.
                </span>
              </div>
              <button
                disabled={isProcessing}
                onClick={handleFundEscrow}
                className="flex items-center gap-2 rounded-xl bg-brand-700 px-4 py-2 text-xs font-bold text-white hover:bg-brand-800 shadow-sm"
              >
                <Lock className="h-3.5 w-3.5" />
                <span>{isProcessing ? "Funding..." : "Lock in Escrow"}</span>
              </button>
            </div>
          )}

          {/* BUYER OTP DISPLAY IN ESCROW / IN_COLLECTION */}
          {!isSeller && (currentStatus === "in_collection" || currentStatus === "escrow_funded") && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                  <Key weight="bold" className="h-4 w-4 text-amber-600" />
                  <span>Your 6-Digit Handshake OTP:</span>
                  <span className="font-mono text-base font-black text-brand-800 ml-1">
                    {offer.otpCode || "892104"}
                  </span>
                </div>
                <span className="text-[11px] text-amber-700 block mt-0.5">
                  Read this OTP to {offer.sellerName} ONLY after you inspect and accept the pre-loved item.
                </span>
              </div>
              <Link
                href={`/collection?offer=${offer.id}`}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800 hover:text-amber-950 bg-amber-200/70 hover:bg-amber-200 px-3 py-1.5 rounded-xl shrink-0 self-start sm:self-auto transition-colors"
              >
                <span>Full Handover Terminal</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          )}

          {/* SELLER OTP VERIFICATION TERMINAL IN CHAT */}
          {isSeller && (currentStatus === "in_collection" || currentStatus === "escrow_funded") && (
            <form
              onSubmit={handleVerifyOtp}
              className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 space-y-2"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-950">
                  <ShieldCheck className="h-4 w-4 text-emerald-700" />
                  <span>Physical Inspection Complete? Enter Buyer&apos;s 6-Digit OTP</span>
                </div>
                <Link
                  href={`/collection?offer=${offer.id}`}
                  className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 hover:text-emerald-950 bg-emerald-200/60 hover:bg-emerald-200 px-2 py-0.5 rounded-lg transition-colors"
                >
                  <span>Full Screen Terminal</span>
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  maxLength={6}
                  placeholder="e.g. 892104"
                  value={enteredOtp}
                  onChange={(e) => {
                    setEnteredOtp(e.target.value);
                    setOtpError("");
                  }}
                  className="w-36 rounded-xl border border-emerald-300 bg-white px-3 py-1.5 font-mono text-center text-sm font-black text-stone-900 tracking-widest focus:outline-none focus:border-brand-700"
                />
                <button
                  type="submit"
                  disabled={isProcessing || enteredOtp.length < 6}
                  className="rounded-xl bg-brand-700 px-4 py-1.5 text-xs font-bold text-white hover:bg-brand-800 disabled:opacity-50 shadow-sm"
                >
                  {isProcessing ? "Verifying..." : "Verify & Release Payout"}
                </button>
                {otpError && (
                  <span className="text-[11px] text-red-600 font-bold">{otpError}</span>
                )}
              </div>
            </form>
          )}

          {/* CHAT INPUT BAR */}
          <form onSubmit={handleSendMessage} className="flex items-center gap-2">
            <input
              type="text"
              placeholder={`Message ${otherPartyName}...`}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              className="flex-1 rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-xs text-stone-900 focus:bg-white focus:border-brand-700 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!inputText.trim()}
              className="rounded-xl bg-stone-900 p-2.5 text-white hover:bg-brand-700 disabled:opacity-40 transition-colors"
            >
              <PaperPlaneTilt weight="bold" className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

