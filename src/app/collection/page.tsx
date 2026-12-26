"use client";

import { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import {
  Key,
  ShieldCheck,
  CheckCircle,
  Warning,
  Clock,
  ArrowRight,
  ArrowLeft,
  ArrowsClockwise,
  Lock,
  Spinner,
  MapPin,
  Phone
} from "@phosphor-icons/react";
import { formatNaira } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import { getLiveOfferById, updateLiveOfferStatus, isSupabaseConfigured } from "@/lib/supabase/data";
import { createClient } from "@/lib/supabase/client";
import { Offer } from "@/lib/types";

function CollectionOtpInner() {
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const router = useRouter();
  const offerId = searchParams.get("offer");

  const [offer, setOffer] = useState<Offer | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [role, setRole] = useState<"buyer" | "seller">("buyer");

  const [isOtpRevealed, setIsOtpRevealed] = useState(false);
  const [checklist, setChecklist] = useState({
    condition: false,
    powered: false,
    accessories: false,
  });

  const [sellerInputCode, setSellerInputCode] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationResult, setVerificationResult] = useState<"idle" | "success" | "error">("idle");
  const [attemptsRemaining, setAttemptsRemaining] = useState(5);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [otpDelivered, setOtpDelivered] = useState(false);
  const [actionError, setActionError] = useState("");
  const [disputeReason, setDisputeReason] = useState("");
  const [showDispute, setShowDispute] = useState(false);
  const [disputeOpened, setDisputeOpened] = useState(false);

  const handleSendOtp = async () => {
    if (!offer) return;
    setIsSendingOtp(true);
    setActionError("");
    const res = await updateLiveOfferStatus(offer.id, "in_collection", { generateOtp: true });
    setIsSendingOtp(false);
    if (!res.success) {
      setActionError(res.error || "Could not create your OTP. Please try again.");
      return;
    }
    setOffer((prev) => (prev ? { ...prev, otpCode: res.offer?.otp_code } : prev));
    setOtpDelivered(Boolean(res.otpSent));
    setIsOtpRevealed(true);
  };

  const handleOpenDispute = async () => {
    if (!offer) return;
    setActionError("");
    try {
      const res = await fetch("/api/disputes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ offerId: offer.id, reason: disputeReason }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setActionError(data.error || "Could not open the dispute. Please try again.");
        return;
      }
      setDisputeOpened(true);
      setShowDispute(false);
    } catch {
      setActionError("Network error. Please try again.");
    }
  };

  const userId = user?.id || "";
  const isOfferBuyer = offer?.buyerId === userId;
  const isOfferSeller = offer?.sellerId === userId;

  useEffect(() => {
    if (!offerId) {
      setIsLoading(false);
      return;
    }

    getLiveOfferById(offerId).then((data) => {
      setOffer(data);
      if (data) {
        // Redirect if offer is cancelled — collection portal no longer needed
        if (data.status === "cancelled") {
          setIsLoading(false);
          router.push("/dashboard/buy");
          return;
        }
        if (data.sellerId === userId) setRole("seller");
        else if (data.buyerId === userId) setRole("buyer");
        if (data.status === "completed" || data.isOtpVerified) {
          setVerificationResult("success");
        }
      }
      setIsLoading(false);
    });

    if (isSupabaseConfigured()) {
      const supabase = createClient();
      const channel = supabase
        .channel(`offer-collection-${offerId}`)
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "offers", filter: `id=eq.${offerId}` },
          async () => {
            const updated = await getLiveOfferById(offerId);
            if (updated) {
              if (updated.status === "cancelled") {
                setOffer(updated);
                setIsLoading(false);
                router.push("/dashboard/buy");
                return;
              }
              setOffer(updated);
              if (updated.sellerId === userId) setRole("seller");
              else if (updated.buyerId === userId) setRole("buyer");
              if (updated.status === "completed" || updated.isOtpVerified) {
                setVerificationResult("success");
              }
            }
          }
        )
        .subscribe();

      let cleanupDone = false;
      return () => {
        cleanupDone = true;
        supabase.removeChannel(channel);
      };
    }
  }, [offerId, userId]);

  // Auto-redirect to dashboard after successful collection completion
  useEffect(() => {
    if (verificationResult === "success" && offer?.status === "completed") {
      const timer = setTimeout(() => {
        if (isOfferBuyer) {
          router.push("/dashboard/buy");
        } else if (isOfferSeller) {
          router.push("/dashboard/sell");
        }
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [verificationResult, offer?.status, isOfferBuyer, isOfferSeller, router]);

  const allChecklistCompleted = checklist.condition && checklist.powered && checklist.accessories;

  const handleSellerVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsVerifying(true);
    setVerificationResult("idle");

    if (offer?.otpCode && sellerInputCode.trim() === offer.otpCode) {
      try {
        if (offer.id) {
          const res = await updateLiveOfferStatus(offer.id, "completed");
          if (!res.success) {
            setActionError(res.error || "Could not complete this order. Please try again.");
            setIsVerifying(false);
            return;
          }
          setOffer((prev) =>
            prev ? { ...prev, status: "completed", isOtpVerified: true } : null
          );
        }
        setVerificationResult("success");
      } catch (err) {
        console.error("Error verifying OTP:", err);
        setVerificationResult("error");
      }
    } else {
      setVerificationResult("error");
      setAttemptsRemaining((prev) => Math.max(0, prev - 1));
    }
    setIsVerifying(false);
  };

  // ── Guest gate ───────────────────────────────────────────────────────────────
  if (!user) {
    return (
      <div className="min-h-[calc(100vh-160px)] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-[18px] border border-stone-200 bg-white p-8 text-center space-y-5">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-100 text-brand-700">
            <Key weight="bold" className="h-8 w-8" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-stone-900 tracking-tight">Sign In to Access Collection Terminal</h2>
            <p className="text-xs text-stone-500 mt-1">
              You must be logged in as either the verified buyer or seller to generate or verify collection OTP codes.
            </p>
          </div>
          <div className="pt-2 space-y-2">
            <Link href="/login?redirect=/collection" className="w-full inline-block rounded-xl bg-brand-700 py-3 text-xs font-bold text-white shadow-md hover:bg-brand-800 transition-colors">
              Sign In to Your Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ── Loading ──────────────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Spinner weight="bold" className="h-8 w-8 text-brand-700 animate-spin" />
      </div>
    );
  }

  // ── No offer found ───────────────────────────────────────────────────────────
  if (!offer) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center space-y-5">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-stone-100 text-stone-400">
          <Lock weight="bold" className="h-8 w-8" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-stone-900 tracking-tight">No Active Transaction Found</h2>
          <p className="text-xs text-stone-500 mt-1">
            {offerId
              ? "This collection session could not be loaded. It may have already been completed or the link is invalid."
              : "Open this page from your dashboard via an active offer in collection status."}
          </p>
        </div>
        <Link href="/dashboard" className="inline-flex items-center gap-2 rounded-xl bg-brand-700 px-6 py-3 text-xs font-bold text-white hover:bg-brand-800 transition-colors">
          <ArrowLeft className="h-4 w-4" /> Back to Dashboard
        </Link>
      </div>
    );
  }

  // ── Access restricted (not a participant) ────────────────────────────────────
  if (!isOfferBuyer && !isOfferSeller) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center space-y-5">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-stone-100 text-stone-400">
          <ShieldCheck className="h-8 w-8" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-stone-900 tracking-tight">Access Restricted</h2>
          <p className="text-xs text-stone-500 mt-1">
            You are not a participant in this transaction. Only the verified buyer or seller can access this collection terminal.
          </p>
        </div>
        <Link href="/dashboard" className="inline-flex items-center gap-2 rounded-xl bg-brand-700 px-6 py-3 text-xs font-bold text-white hover:bg-brand-800 transition-colors">
          <ArrowLeft className="h-4 w-4" /> Back to Dashboard
        </Link>
      </div>
    );
  }

  // ── Main page ────────────────────────────────────────────────────────────────
  const commissionKobo = Math.round(offer.amountKobo * 0.1);
  const sellerPayoutKobo = offer.amountKobo - commissionKobo;

  const disputePanel = (
    <div className="rounded-[14px] border border-stone-200 bg-stone-50 p-4 space-y-3 text-xs">
      {disputeOpened ? (
        <p className="text-emerald-800 font-medium">Your dispute is open. Our team will review it and notify you.</p>
      ) : showDispute ? (
        <>
          <label htmlFor="dispute-reason" className="block font-medium text-stone-700">What went wrong?</label>
          <textarea
            id="dispute-reason"
            rows={3}
            maxLength={2000}
            value={disputeReason}
            onChange={(e) => setDisputeReason(e.target.value)}
            className="w-full rounded-[12px] border border-stone-300 bg-white p-3 text-stone-900 focus:border-brand-700 focus:outline-none"
          />
          <div className="flex gap-4">
            <button
              type="button"
              onClick={handleOpenDispute}
              disabled={disputeReason.trim().length < 10}
              className="font-bold text-rose-600 hover:underline disabled:opacity-40"
            >
              Submit dispute
            </button>
            <button type="button" onClick={() => setShowDispute(false)} className="font-medium text-stone-500 hover:underline">
              Cancel
            </button>
          </div>
        </>
      ) : (
        <button type="button" onClick={() => setShowDispute(true)} className="font-bold text-rose-600 hover:underline">
          Problem with this order? Open a dispute
        </button>
      )}
      {actionError && <p className="font-medium text-rose-700">{actionError}</p>}
    </div>
  );

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8 space-y-6 bg-[#f5f5f7] min-h-screen">
      {/* In-app navigation */}
      <div className="flex items-center gap-2">
        <Link href="/dashboard" className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-600 hover:text-stone-900 bg-white border border-stone-200 px-3 py-1.5 rounded-xl shadow-xs">
          <ArrowLeft className="h-3.5 w-3.5" /> <span>Back to Dashboard</span>
        </Link>
      </div>

      {/* Header */}
      <div className="border-b border-stone-200 pb-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Key weight="bold" className="h-6 w-6 text-brand-700" />
              <h1 className="text-xl sm:text-2xl font-semibold text-stone-900 tracking-tight">Collection &amp; OTP Authentication Terminal</h1>
            </div>
            <p className="text-xs text-stone-500 mt-1">Secure 2-Factor Physical Handover Protocol</p>
          </div>
          <div className="text-right sm:border-l sm:border-stone-100 sm:pl-4">
            <div className="text-xs text-stone-400">Escrow Value</div>
            <div className="text-base font-semibold text-brand-700">{formatNaira(offer.amountKobo)}</div>
          </div>
        </div>
        <div className="mt-4 flex items-center gap-3">
          <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-medium ${
            offer.status === "completed" ? "bg-emerald-100 text-emerald-900" : offer.status === "in_collection" ? "bg-amber-100 text-amber-900" : "bg-stone-100 text-stone-800"
          }`}>
            {offer.status === "in_collection" ? "Awaiting Collection" : offer.status.replace("_", " ").toUpperCase()}
          </span>
          <span className="text-xs text-stone-500">Buyer: {offer.buyerName} • Seller: {offer.sellerName}</span>
        </div>
      </div>

      {/* Transaction Summary Card */}
      <div className="rounded-[18px] border border-stone-200 bg-white p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-3.5">
          <div className="relative h-14 w-14 rounded-[12px] overflow-hidden bg-stone-100 border border-stone-200 shrink-0">
            {offer.listingImage ? (
              <img src={offer.listingImage} alt="" className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-stone-300">
                <ShieldCheck className="h-6 w-6" />
              </div>
            )}
          </div>
          <div>
            <span className="font-mono text-xs text-stone-400">{offer.id.slice(0, 12).toUpperCase()}</span>
            <h3 className="text-sm font-medium text-stone-900 line-clamp-1">{offer.listingTitle}</h3>
            <div className="flex items-center gap-3 text-xs text-stone-500 mt-0.5">
              <span>Buyer: <strong>{offer.buyerName}</strong></span> <span>&bull;</span> <span>Seller: <strong>{offer.sellerName}</strong></span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-emerald-800 font-bold mt-1.5">
              <MapPin className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
              <span>
                Verified Handover: {[
                  offer.sellerAddress?.houseNumber,
                  offer.sellerAddress?.landmark,
                  offer.sellerAddress?.area,
                  offer.sellerAddress?.city,
                  offer.sellerAddress?.state,
                ].filter(Boolean).join(", ") || `${offer.sellerAddress?.area || "Lagos"}, ${offer.sellerAddress?.state || "Nigeria"}`}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* BUYER INTERFACE */}
      {isOfferBuyer && verificationResult === "success" && (
        <div className="rounded-[18px] border border-emerald-200 bg-emerald-50/60 p-8 sm:p-12 text-center space-y-4">
          <div className="relative mx-auto flex items-center justify-center">
            <div className="relative z-10 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 shadow-sm animate-pop-in">
              <CheckCircle weight="fill" className="h-9 w-9" />
            </div>
            <div className="absolute h-24 w-24 rounded-full bg-emerald-200/50 animate-ping opacity-25" />
          </div>
          <h3 className="text-xl font-semibold text-stone-900 tracking-tight">Collection Complete</h3>
          <p className="text-xs text-stone-600 max-w-md mx-auto leading-relaxed">
            The seller has verified your OTP. Funds have been released to their wallet and the transaction is complete.
          </p>
          <div className="rounded-[14px] border border-emerald-200 bg-white p-4 max-w-sm mx-auto text-xs space-y-2">
            <div className="flex justify-between text-stone-500"><span>Sale Amount:</span><span>{formatNaira(offer.amountKobo)}</span></div>
            <div className="flex justify-between text-stone-500"><span>Status:</span><span className="text-emerald-700 font-semibold">Completed</span></div>
          </div>
          <div className="pt-4">
            <button
              onClick={() => router.push("/dashboard")}
              className="inline-flex items-center gap-2 rounded-full bg-brand-700 px-6 py-3 text-xs font-bold text-white shadow-md hover:bg-brand-800 transition-all active:scale-[0.95]"
            >
              <ArrowRight className="h-4 w-4" /> <span>Back to Dashboard</span>
            </button>
          </div>
        </div>
      )}

      {isOfferBuyer && verificationResult !== "success" && (
        <div className="rounded-[18px] border border-stone-200 bg-white p-6 sm:p-8 space-y-6">
          <div>
            <span className="text-xs font-medium uppercase tracking-widest text-brand-700">Buyer Collection Protocol</span>
            <h2 className="text-lg font-semibold text-stone-900 mt-1 tracking-tight">Step 1: Complete Physical Item Inspection</h2>
            <p className="text-xs text-stone-500 mt-1">
              Do not reveal your OTP until you have personally handled, powered on, and inspected the item.
            </p>
          </div>

          <div className="rounded-[14px] border border-stone-200 bg-stone-50 p-4 space-y-3">
            <h4 className="text-xs font-medium uppercase tracking-widest text-stone-700">Required Buyer Verification Checklist:</h4>
            <label className="flex items-center gap-3 text-xs text-stone-800 cursor-pointer">
              <input
                type="checkbox"
                checked={checklist.condition}
                onChange={(e) => setChecklist({ ...checklist, condition: e.target.checked })}
                className="h-4 w-4 rounded border-stone-300 text-brand-700 accent-brand-700"
              />
              <span>I have physically inspected the casing, screen, and aesthetic condition.</span>
            </label>
            <label className="flex items-center gap-3 text-xs text-stone-800 cursor-pointer">
              <input
                type="checkbox"
                checked={checklist.powered}
                onChange={(e) => setChecklist({ ...checklist, powered: e.target.checked })}
                className="h-4 w-4 rounded border-stone-300 text-brand-700 accent-brand-700"
              />
              <span>I have tested the power switch, battery life, and core functions.</span>
            </label>
            <label className="flex items-center gap-3 text-xs text-stone-800 cursor-pointer">
              <input
                type="checkbox"
                checked={checklist.accessories}
                onChange={(e) => setChecklist({ ...checklist, accessories: e.target.checked })}
                className="h-4 w-4 rounded border-stone-300 text-brand-700 accent-brand-700"
              />
              <span>All declared chargers, cables, and packaging have been handed over.</span>
            </label>
          </div>

          {!isOtpRevealed ? (
            <div className="text-center pt-2">
              <button
                disabled={!allChecklistCompleted || isSendingOtp}
                onClick={handleSendOtp}
                className="rounded-xl bg-brand-700 px-8 py-3.5 text-xs font-bold text-white shadow-md hover:bg-brand-800 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
              >
                {isSendingOtp ? "Sending..." : "I Am Satisfied • Send OTP to WhatsApp"}
              </button>
              {!allChecklistCompleted && (
                <p className="text-[11px] text-stone-400 mt-2">Check all 3 verification boxes above to enable OTP generation.</p>
              )}
            </div>
          ) : (
            <div className="rounded-[18px] border border-brand-300 bg-brand-50/50 p-6 text-center space-y-4">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-brand-200/80 px-3 py-1 text-xs font-bold text-brand-900">
                <Phone className="h-3.5 w-3.5 text-brand-700" /> <span>{otpDelivered ? "OTP Sent via WhatsApp" : "Your OTP"}</span>
              </div>
              <div>
                                <div className="mt-2 text-xl font-semibold text-brand-900">
                  {otpDelivered ? (
                    "Your 6-digit collection OTP has been sent to your WhatsApp."
                  ) : (
                    <>
                      <span className="block text-xs font-medium text-amber-800">We could not reach your WhatsApp, so here is your code:</span>
                      <span className="mt-1 block font-mono text-3xl tracking-widest">{offer.otpCode}</span>
                    </>
                  )}
                </div>
              </div>
              <p className="text-xs text-stone-600 max-w-md mx-auto leading-relaxed">
                Give the 6-digit code verbally to the seller (<strong>{offer.sellerName}</strong>). When they enter it, your funds will be released to their wallet.
              </p>
              <div className="pt-2">
                <button onClick={handleSendOtp} disabled={isSendingOtp} className="text-xs font-bold text-brand-700 hover:underline disabled:opacity-40">
                  {isSendingOtp ? "Sending..." : "Send a new code"}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SELLER INTERFACE */}
      {isOfferSeller && (
        <div className="rounded-[18px] border border-stone-200 bg-white p-6 sm:p-8 space-y-6">
          <div>
            <span className="text-xs font-medium uppercase tracking-widest text-brand-700">Seller Authentication Terminal</span>
            <h2 className="text-lg font-semibold text-stone-900 mt-1 tracking-tight">Input Buyer&apos;s 6-Digit OTP</h2>
            <p className="text-xs text-stone-500 mt-1">
              Ask the buyer for the OTP generated on their phone after they inspect the item.
            </p>
          </div>

          {verificationResult === "success" ? (
            <div className="rounded-[18px] border border-emerald-200 bg-emerald-50/60 p-8 text-center space-y-4">
              <div className="relative mx-auto flex items-center justify-center">
                <div className="relative z-10 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 shadow-sm animate-pop-in">
                  <CheckCircle weight="fill" className="h-9 w-9" />
                </div>
                <div className="absolute h-24 w-24 rounded-full bg-emerald-200/50 animate-ping opacity-25" />
              </div>
              <h3 className="text-xl font-semibold text-stone-900 tracking-tight">OTP Verified. Collection Complete.</h3>
              <p className="text-xs text-stone-600 max-w-md mx-auto">
                The settlement has been recorded in the immutable double-entry ledger. Your earnings have been credited to your wallet.
              </p>
              <div className="rounded-[14px] border border-emerald-200 bg-white p-4 max-w-sm mx-auto text-xs space-y-2">
                <div className="flex justify-between text-stone-500"><span>Gross Sale:</span><span>{formatNaira(offer.amountKobo)}</span></div>
                <div className="flex justify-between text-stone-500"><span>10% Platform Fee:</span><span>-{formatNaira(commissionKobo)}</span></div>
                <div className="flex justify-between pt-2 border-t border-stone-200 text-sm font-semibold text-emerald-800"><span>Your Net Payout:</span><span>{formatNaira(sellerPayoutKobo)}</span></div>
              </div>
              <div className="pt-2">
                <Link href="/dashboard/wallet" className="inline-flex items-center gap-2 rounded-full bg-brand-700 px-6 py-3 text-xs font-medium text-white hover:bg-brand-800 transition-all active:scale-[0.95]">
                  <span>View Wallet &amp; Withdraw (BVN)</span> <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSellerVerify} className="space-y-5 max-w-md mx-auto">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-stone-500 block mb-2 text-center">Enter 6-Digit Buyer Code</label>
                <input
                  type="text"
                  maxLength={6}
                  placeholder="••••••"
                  value={sellerInputCode}
                  onChange={(e) => setSellerInputCode(e.target.value.replace(/\D/g, ""))}
                  required
                  className="w-full text-center text-3xl font-mono font-black tracking-widest rounded-2xl border-2 border-stone-300 py-3 text-stone-900 focus:border-brand-700 focus:outline-none"
                />
                <div className="flex justify-between text-[11px] text-stone-400 mt-2 px-1">
                  <span>Attempts remaining: {attemptsRemaining}</span> <span>Code format: 6 numeric digits</span>
                </div>
              </div>
              {verificationResult === "error" && (
                <div className="flex items-center gap-2 rounded-[12px] bg-rose-50 p-3 text-xs font-medium text-rose-700 border border-rose-200">
                  <Warning weight="bold" className="h-4 w-4 shrink-0" />
                  <span>Invalid OTP code. Please check with the buyer and try again.</span>
                </div>
              )}
              <button
                type="submit"
                disabled={sellerInputCode.length !== 6 || isVerifying || attemptsRemaining === 0}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-brand-700 py-3.5 text-xs font-bold text-white shadow-md hover:bg-brand-800 disabled:opacity-40 transition-colors"
              >
                {isVerifying ? (
                  <>
                    <ArrowsClockwise weight="bold" className="h-4 w-4 animate-spin" /> <span>Verifying with Escrow Ledger...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck weight="bold" className="h-4 w-4" /> <span>Authenticate Collection &amp; Claim Settlement</span>
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      )}

      {disputePanel}
    </div>
  );
}

export default function CollectionOtpPage() {
  return (
    <Suspense fallback={<div className="flex min-h-[400px] items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-700 border-t-transparent" /></div>}>
      <CollectionOtpInner />
    </Suspense>
  );
}