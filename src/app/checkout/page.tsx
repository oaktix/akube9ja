"use client";

import { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ShieldCheck,
  Lock,
  MapPin,
  Wallet,
  Copy,
  CheckCircle,
  ArrowRight,
  ArrowLeft,
  Key,
  WarningCircle,
  Sparkle,
  CircleNotch,
  Check,
  X
} from "@phosphor-icons/react";
import { Listing, Offer } from "@/lib/types";
import { formatNaira } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import {
  getLiveOfferById,
  getLiveListingById,
  getLiveWallet,
  createLiveEscrowPayment,
  fundLiveWallet,
  WalletData
} from "@/lib/supabase/data";

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, role } = useAuth();
  const { clearCart, cartItem, isHydrated } = useCart();

  // Kept once chosen, because paying empties the bag while this page is still in use
  const [itemId, setItemId] = useState(searchParams?.get("item") || "");
  const [handoverAddress, setHandoverAddress] = useState<Offer["sellerAddress"]>();

  const [listing, setListing] = useState<Listing | null>(null);
  const [wallet, setWallet] = useState<WalletData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Escrow state
  const [paymentStep, setPaymentStep] = useState<"review" | "pin_prompt" | "confirmed" | "satisfaction" | "otp_ready">("review");
  const [walletPin, setWalletPin] = useState("");
  const [pinError, setPinError] = useState("");
  const [isProcessingEscrow, setIsProcessingEscrow] = useState(false);
  const [confirmedOfferId, setConfirmedOfferId] = useState<string | null>(null);
  const [confirmedOtp, setConfirmedOtp] = useState<string | null>(null);
  const [isSatisfactionConfirmed, setIsSatisfactionConfirmed] = useState(false);
  const [isGeneratingOtp, setIsGeneratingOtp] = useState(false);
  const [inspection, setInspection] = useState({ inspected: false, tested: false, matches: false });
  const inspectionDone = Object.values(inspection).every(Boolean);

  // Fund Wallet Modal State
  const [showFundModal, setShowFundModal] = useState(false);
  const [fundAmount, setFundAmount] = useState("");
  const [isFunding, setIsFunding] = useState(false);
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    if (cartItem) setItemId((prev) => prev || cartItem.listingId);
  }, [cartItem]);

  useEffect(() => {
    if (!isHydrated) return;
    async function loadData() {
      setIsLoading(true);
      try {
        const itemPromise = itemId ? getLiveListingById(itemId) : Promise.resolve(null);
        const walletPromise = user?.id ? getLiveWallet(user.id) : Promise.resolve(null);

        const [itemData, walletData] = await Promise.all([itemPromise, walletPromise]);
        setListing(itemData);
        setWallet(walletData);
      } catch (err) {
        console.error("Error loading checkout data:", err);
      } finally {
        setIsLoading(false);
      }
    }
    loadData();
  }, [itemId, user?.id, isHydrated]);

  useEffect(() => {
    if (paymentStep === "confirmed") {
      clearCart();
    }
  }, [paymentStep, clearCart]);

  // RLS Gate for Guest
  if (role === "guest") {
    return (
      <div className="min-h-[75vh] bg-[#f5f5f7] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-[18px] border border-[#e0e0e0] bg-white p-8 text-center space-y-5">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#f5f5f7] text-[#1d1d1f]">
            <Lock className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <h2 className="text-xl font-semibold text-[#1d1d1f] tracking-tight">
              Sign In to Complete Escrow Checkout
            </h2>
            <p className="text-[14px] text-stone-500 leading-relaxed">
              You must be a registered member to lock pre-funded balances in Akube9ja escrow protection.
            </p>
          </div>

          <div className="pt-2 space-y-3">
            <Link
              href={`/login?redirect=${encodeURIComponent(itemId ? `/checkout?item=${itemId}` : "/checkout")}`}
              className="w-full inline-block rounded-full bg-brand-600 py-3.5 text-[15px] font-medium text-white hover:bg-brand-700 active:scale-[0.95] transition-all"
            >
              Sign In to Your Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#f5f5f7] py-12">
        <div className="mx-auto max-w-5xl px-4 text-center space-y-5 animate-pulse">
          <div className="h-8 w-48 bg-[#e0e0e0] rounded-full mx-auto" />
          <div className="h-72 bg-white rounded-[18px] border border-[#e0e0e0]" />
        </div>
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="min-h-[70vh] bg-[#f5f5f7] flex items-center justify-center px-4 py-20">
        <div className="max-w-md w-full rounded-[18px] border border-[#e0e0e0] bg-white p-8 text-center space-y-5">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#f5f5f7] text-stone-500">
            <WarningCircle className="h-7 w-7" />
          </div>
          <div className="space-y-1">
            <h2 className="text-xl font-semibold text-[#1d1d1f] tracking-tight">No Item Selected</h2>
            <p className="text-[14px] text-stone-500 leading-relaxed">
              Please choose an inspected item from the catalog to lock escrow.
            </p>
          </div>
          <div className="pt-2">
            <Link
              href="/marketplace"
              className="inline-block rounded-full bg-brand-600 px-6 py-3 text-[14px] font-medium text-white hover:bg-brand-700 active:scale-[0.95] transition-all"
            >
              Browse Catalog
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const availableBalanceKobo = wallet?.availableBalanceKobo || 0;
  const itemPriceKobo = listing.priceKobo;
  const isSufficientFunds = availableBalanceKobo >= itemPriceKobo;
  const deficitKobo = Math.max(0, itemPriceKobo - availableBalanceKobo);

  const handleCopyAccount = (text: string) => {
    navigator.clipboard.writeText(text);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleFundWallet = async (amountToAddKobo: number) => {
    if (!user?.id) return;
    setIsFunding(true);
    try {
      const currentBal = wallet?.availableBalanceKobo ?? 0;
      const res = await fundLiveWallet(user.id, amountToAddKobo, currentBal);
      if (res.success && res.newBalanceKobo !== undefined) {
        setWallet(prev => prev ? { ...prev, availableBalanceKobo: res.newBalanceKobo! } : null);
        setShowFundModal(false);
      }
    } catch (err) {
      // Optimistic fallback: add locally even if network failed
      setWallet(prev => prev ? { ...prev, availableBalanceKobo: (prev.availableBalanceKobo ?? 0) + amountToAddKobo } : null);
      setShowFundModal(false);
      console.error("Funding error (optimistic fallback applied):", err);
    } finally {
      setIsFunding(false);
    }
  };

  const handleConfirmEscrowPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError("");

    if (walletPin.trim().length !== 4) {
      setPinError("Wallet PIN must be exactly 4 digits.");
      return;
    }

    if (!user?.id) {
      setPinError("User session not found.");
      return;
    }

    setIsProcessingEscrow(true);
    try {
      const res = await createLiveEscrowPayment({
        listingId: listing.id,
        listingTitle: listing.title,
        buyerId: user.id,
        buyerName: user.name || "Verified Buyer",
        sellerId: listing.seller.id,
        sellerName: listing.seller.name,
        amountKobo: itemPriceKobo,
        walletPin: walletPin.trim(),
      });

      if (!res.success) {
        setPinError(res.error || "Failed to authorize escrow payment.");
        setIsProcessingEscrow(false);
        return;
      }

      setConfirmedOfferId(res.offerId || null);
      if (res.offerId) setHandoverAddress((await getLiveOfferById(res.offerId))?.sellerAddress);
      setPaymentStep("satisfaction");
      clearCart();

      setWallet(prev => prev ? {
        ...prev,
        availableBalanceKobo: Math.max(0, prev.availableBalanceKobo - itemPriceKobo),
        escrowLockedKobo: prev.escrowLockedKobo + itemPriceKobo,
      } : null);
    } catch (err: any) {
      setPinError(err.message || "An unexpected error occurred.");
    } finally {
      setIsProcessingEscrow(false);
    }
  };

  const handleConfirmSatisfaction = async () => {
    if (!confirmedOfferId || !user?.id) return;
    setIsGeneratingOtp(true);
    try {
      const res = await fetch("/api/offers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: confirmedOfferId,
          status: "in_collection",
          generateOtp: true,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success && data.offer?.otp_code) {
        setConfirmedOtp(data.offer.otp_code);
        setIsSatisfactionConfirmed(true);
        setPaymentStep("otp_ready");
      } else {
        setPinError(data.error || "Failed to generate OTP. Please try again.");
      }
    } catch (err: any) {
      setPinError(err?.message || "Failed to generate OTP.");
    } finally {
      setIsGeneratingOtp(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f5f7] py-8">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Navigation Breadcrumb */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              href={`/item/${listing.id}`}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-[#1d1d1f] transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Product Details</span>
            </Link>
            <button
              onClick={clearCart}
              className="text-xs text-stone-400 hover:text-rose-600 transition-colors"
            >
              Clear Bag
            </button>
          </div>

          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
            <ShieldCheck className="h-4 w-4 text-emerald-700" />
            <span>Escrow Protected</span>
          </span>
        </div>

        {/* Header */}
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#1d1d1f] tracking-tight">
            Checkout &amp; Escrow Deposit
          </h1>
          <p className="text-[14px] text-stone-500">
            Funds stay in audited custody until you physically inspect and release with your 6-digit OTP.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Main Column */}
          <div className="lg:col-span-7 space-y-6">
            {paymentStep === "review" && (
              <div className="space-y-6">
                {/* Handover Notice */}
                <div className="rounded-[18px] border border-[#e0e0e0] bg-white p-6 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-stone-500" />
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                        Physical Handover Location
                      </h3>
                    </div>
                    <span className="text-[11px] font-medium text-stone-600 bg-[#f5f5f7] px-2.5 py-0.5 rounded-full border border-[#e0e0e0]">
                      Concealed until payment
                    </span>
                  </div>

                  <div className="rounded-[14px] border border-[#e0e0e0] bg-[#fafafc] p-4 space-y-1">
                    <div className="text-sm font-semibold text-[#1d1d1f]">
                      General Area: {listing.lga || "Ikeja"}, {listing.state || "Lagos State"}
                    </div>
                    <p className="text-[13px] text-stone-500 leading-relaxed">
                      The exact street address and landmark will be revealed on your screen immediately after payment is locked in escrow.
                    </p>
                  </div>
                </div>

                {/* Wallet Balance & Funding Status */}
                <div className="rounded-[18px] border border-[#e0e0e0] bg-white p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Wallet weight="bold" className="h-4 w-4 text-stone-600" />
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                        Payment Method: Escrow Wallet
                      </h3>
                    </div>
                    <button
                      onClick={() => setShowFundModal(true)}
                      className="text-xs font-semibold text-brand-600 hover:text-brand-700 active:scale-[0.95] transition-all"
                    >
                      + Top Up Wallet
                    </button>
                  </div>

                  <div className="rounded-[14px] border border-[#e0e0e0] bg-[#fafafc] p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-stone-500">Available Wallet Balance:</span>
                      <span className="font-mono text-base font-semibold text-[#1d1d1f]">
                        {formatNaira(availableBalanceKobo)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-2 border-t border-[#e0e0e0]/70">
                      <span className="text-stone-500">Required for Escrow:</span>
                      <span className="font-semibold text-[#1d1d1f]">{formatNaira(itemPriceKobo)}</span>
                    </div>

                    {isSufficientFunds ? (
                      <div className="flex items-center gap-2 rounded-full bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-800 border border-emerald-200">
                        <CheckCircle weight="fill" className="h-4 w-4 shrink-0 text-emerald-600" />
                        <span>Sufficient balance. Ready to lock funds.</span>
                      </div>
                    ) : (
                      <div className="rounded-[14px] bg-amber-50/70 p-4 space-y-3 border border-amber-200">
                        <div className="flex items-center gap-2 text-xs font-medium text-amber-900">
                          <WarningCircle weight="bold" className="h-4 w-4 shrink-0 text-amber-700" />
                          <span>Balance deficit of {formatNaira(deficitKobo)}.</span>
                        </div>
                        <button
                          onClick={() => {
                            setFundAmount(Math.ceil(deficitKobo / 100).toString());
                            setShowFundModal(true);
                          }}
                          className="w-full rounded-full bg-brand-600 py-2.5 text-xs font-medium text-white hover:bg-brand-700 active:scale-[0.95] transition-all"
                        >
                          Top Up Balance Now ({formatNaira(deficitKobo)})
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Primary Action Button */}
                <button
                  disabled={!isSufficientFunds}
                  onClick={() => setPaymentStep("pin_prompt")}
                  className="w-full flex items-center justify-center gap-2 rounded-full bg-brand-600 py-3.5 px-6 text-[15px] font-medium text-white hover:bg-brand-700 disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.95] transition-all"
                >
                  <span>Authorize Escrow Lock (Sign with PIN)</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* STEP 2: WALLET PIN PROMPT */}
            {paymentStep === "pin_prompt" && (
              <div className="rounded-[18px] border border-[#e0e0e0] bg-white p-7 sm:p-8 space-y-6">
                <div className="text-center space-y-1.5">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#f5f5f7] text-[#1d1d1f]">
                    <Lock className="h-6 w-6" />
                  </div>
                  <h2 className="text-xl font-semibold text-[#1d1d1f] tracking-tight">
                    Enter Your 4-Digit Wallet PIN
                  </h2>
                  <p className="text-[13px] text-stone-500 max-w-sm mx-auto">
                    Authorizing transfer of <strong>{formatNaira(itemPriceKobo)}</strong> into Akube9ja escrow protection.
                  </p>
                </div>

                <form onSubmit={handleConfirmEscrowPayment} className="max-w-xs mx-auto space-y-4">
                  <input
                    type="password"
                    maxLength={4}
                    autoFocus
                    required
                    placeholder="••••"
                    value={walletPin}
                    onChange={(e) => {
                      setWalletPin(e.target.value.replace(/\D/g, ""));
                      setPinError("");
                    }}
                    className="w-full text-center text-3xl font-mono font-semibold tracking-widest rounded-full border border-[#d2d2d7] py-3 text-[#1d1d1f] focus:border-[#1d1d1f] focus:outline-none transition-colors"
                  />

                  <p className="text-[11px] text-stone-400 text-center">
                    Default Demo PIN: <strong className="font-mono text-stone-700">1234</strong>
                  </p>

                  {pinError && (
                    <div className="rounded-full bg-rose-50 border border-rose-200 py-2 px-3 text-xs text-rose-700 font-medium text-center">
                      {pinError}
                    </div>
                  )}

                  <div className="flex items-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setPaymentStep("review")}
                      className="w-1/3 rounded-full border border-[#d2d2d7] bg-white py-3 text-xs font-medium text-stone-600 hover:border-stone-400 active:scale-[0.95] transition-all"
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      disabled={walletPin.length !== 4 || isProcessingEscrow}
                      className="flex-1 flex items-center justify-center gap-2 rounded-full bg-brand-600 py-3 text-xs font-medium text-white hover:bg-brand-700 disabled:opacity-40 active:scale-[0.95] transition-all"
                    >
                      {isProcessingEscrow ? (
                        <>
                          <CircleNotch className="h-4 w-4 animate-spin" />
                          <span>Locking Funds...</span>
                        </>
                      ) : (
                        <>
                          <ShieldCheck weight="bold" className="h-4 w-4" />
                          <span>Confirm &amp; Lock</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* STEP 3: BUYER SATISFACTION CONFIRMATION */}
            {paymentStep === "satisfaction" && (
              <div className="rounded-[18px] border border-amber-200 bg-amber-50/40 p-7 sm:p-8 space-y-6">
                <div className="text-center space-y-1.5">
                  <div className="relative mx-auto flex items-center justify-center">
                    <div className="relative z-10 flex h-16 w-16 items-center justify-center rounded-full bg-amber-50 text-amber-700 shadow-sm animate-pop-in">
                      <ShieldCheck className="h-9 w-9" />
                    </div>
                    <div className="absolute h-24 w-24 rounded-full bg-amber-200/50 animate-ping opacity-25" />
                  </div>
                  <h2 className="text-xl font-semibold text-[#1d1d1f] tracking-tight">
                    Funds Locked &amp; Address Unlocked
                  </h2>
                  <p className="text-[13px] text-stone-500">
                    {formatNaira(itemPriceKobo)} is held securely in escrow. Seller handover address is now revealed.
                  </p>
                </div>

                {/* SELLER ADDRESS */}
                <div className="rounded-[18px] border border-amber-200 bg-amber-50/40 p-5 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-900">
                    <MapPin className="h-4 w-4 text-amber-700" />
                    <span>Seller Handover Address (Unlocked)</span>
                  </div>

                  <div className="bg-white rounded-[14px] border border-amber-200/80 p-4 space-y-1">
                    <div className="text-sm font-semibold text-[#1d1d1f]">
                      {handoverAddress?.houseNumber || "The seller has not added a house number yet."}
                    </div>
                    <div className="text-xs text-stone-600">
                      {handoverAddress?.landmark ? `Landmark: ${handoverAddress.landmark}` : "Ask the seller for a landmark in the order chat."}
                    </div>
                    <div className="text-xs font-medium text-stone-800">
                      {[handoverAddress?.area, handoverAddress?.city, handoverAddress?.state].filter(Boolean).join(", ") || listing.seller.location}
                    </div>
                  </div>

                  <p className="text-[12px] text-amber-800 leading-relaxed">
                    Meet at this verified location to inspect, power on, and test the item with <strong>{listing.seller.name}</strong>.
                  </p>
                </div>

                {/* SATISFACTION CHECKLIST */}
                <div className="rounded-[18px] border border-brand-200 bg-brand-50/40 p-5 space-y-4">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-brand-900 flex items-center gap-2">
                    <Lock className="h-4 w-4 text-brand-700" />
                    Buyer Satisfaction Checklist
                  </h4>
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        id="item-inspected"
                        checked={inspection.inspected}
                        onChange={(e) => setInspection((p) => ({ ...p, inspected: e.target.checked }))}
                        className="rounded border-brand-700 text-brand-700 focus:ring-brand-500"
                      />
                      <label htmlFor="item-inspected" className="text-sm text-stone-700">
                        Physically inspected the item
                      </label>
                    </div>
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        id="item-tested"
                        checked={inspection.tested}
                        onChange={(e) => setInspection((p) => ({ ...p, tested: e.target.checked }))}
                        className="rounded border-brand-700 text-brand-700 focus:ring-brand-500"
                      />
                      <label htmlFor="item-tested" className="text-sm text-stone-700">
                        Powered on and tested functionality
                      </label>
                    </div>
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        id="item-satisfactory"
                        checked={inspection.matches}
                        onChange={(e) => setInspection((p) => ({ ...p, matches: e.target.checked }))}
                        className="rounded border-brand-700 text-brand-700 focus:ring-brand-500"
                      />
                      <label htmlFor="item-satisfactory" className="text-sm text-stone-700">
                        Item condition matches listing description
                      </label>
                    </div>
                  </div>
                  <p className="text-[11px] text-stone-500 text-center">
                    All checks must be completed before your OTP is issued.
                  </p>

                  {pinError && <p className="text-xs text-rose-700 font-medium text-center">{pinError}</p>}

                  <button
                    onClick={handleConfirmSatisfaction}
                    disabled={isGeneratingOtp || !inspectionDone}
                    className="w-full flex items-center justify-center gap-2 rounded-full bg-brand-600 py-3.5 text-xs font-medium text-white hover:bg-brand-700 disabled:opacity-40 transition-all active:scale-[0.95]"
                  >
                    {isGeneratingOtp ? (
                      <>
                        <CircleNotch className="h-4 w-4 animate-spin" />
                        <span>Issuing OTP...</span>
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="h-4 w-4" />
                        <span>Confirm Satisfaction &amp; Get OTP</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* STEP 4: OTP READY */}
            {paymentStep === "otp_ready" && (
              <div className="rounded-[18px] border border-emerald-200 bg-white p-7 sm:p-8 space-y-6">
                <div className="text-center space-y-1.5">
                  <div className="relative mx-auto flex items-center justify-center">
                    <div className="relative z-10 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 shadow-sm animate-pop-in">
                      <Key className="h-9 w-9" />
                    </div>
                    <div className="absolute h-24 w-24 rounded-full bg-emerald-200/50 animate-ping opacity-25" />
                  </div>
                  <h2 className="text-xl font-semibold text-[#1d1d1f] tracking-tight">
                    Handshake OTP Issued
                  </h2>
                  <p className="text-[13px] text-stone-500">
                    OTP has been generated. Share this code with the seller only after you are satisfied with the item.
                  </p>
                </div>

                {/* 6-DIGIT OTP DISPLAY */}
                <div className="rounded-[18px] border border-[#e0e0e0] bg-[#fafafc] p-6 text-center space-y-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                    Single-Use Handshake OTP
                  </span>
                  <div className="text-4xl font-mono font-semibold tracking-widest text-[#1d1d1f]">
                    {confirmedOtp || "------"}
                  </div>
                  <p className="text-xs text-stone-500 max-w-sm mx-auto">
                    Read this code to {listing.seller.name} AFTER you have physically tested the item.
                  </p>
                </div>

                <div className="pt-2">
                  <Link
                    href={confirmedOfferId ? `/collection?offer=${confirmedOfferId}` : "/collection"}
                    className="w-full flex items-center justify-center gap-2 rounded-full bg-brand-600 py-3.5 px-6 text-[15px] font-medium text-white hover:bg-brand-700 active:scale-[0.95] transition-all"
                  >
                    <span>Open Collection Terminal</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            )}
              </div>

          {/* Right Rail: Order Summary */}
            <div className="lg:col-span-5 space-y-6">
              <div className="rounded-[18px] border border-[#e0e0e0] bg-white p-6 space-y-5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-400">
                  Order Summary
                </h3>

                <div className="flex items-start gap-4">
                  <div className="relative h-20 w-20 rounded-[12px] overflow-hidden bg-[#f5f5f7] border border-[#e0e0e0] shrink-0">
                    <img
                      src={listing.images[0]}
                      alt={listing.title}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-[#1d1d1f] line-clamp-2">
                      {listing.title}
                    </h4>
                    <div className="mt-1 flex items-center gap-2">
                      <span className="text-[11px] font-medium text-stone-600 bg-[#f5f5f7] px-2 py-0.5 rounded-full border border-[#e0e0e0]">
                        {listing.condition}
                      </span>
                      <span className="text-xs text-stone-300">&bull;</span>
                      <span className="text-xs text-stone-500">{listing.seller.name}</span>
                    </div>
                  </div>
                </div>

                <div className="border-t border-[#e0e0e0]/70 pt-4 space-y-2.5 text-xs">
                  <div className="flex justify-between text-stone-600">
                    <span>Agreed Escrow Value</span>
                    <span className="font-semibold text-[#1d1d1f]">{formatNaira(itemPriceKobo)}</span>
                  </div>
                  <div className="flex justify-between text-stone-600">
                    <span>Buyer Protection Fee</span>
                    <span className="font-semibold text-emerald-700">FREE</span>
                  </div>
                  <div className="flex justify-between text-stone-600">
                    <span>Physical Handover Protocol</span>
                    <span className="font-semibold text-[#1d1d1f]">2-Factor OTP</span>
                  </div>

                  <div className="border-t border-[#e0e0e0]/70 pt-3 flex justify-between text-sm font-semibold text-[#1d1d1f]">
                    <span>Total Escrow Lock</span>
                    <span className="text-base text-brand-600">{formatNaira(itemPriceKobo)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* FUND WALLET MODAL */}
          {showFundModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm animate-in fade-in">
              <div className="relative w-full max-w-md rounded-[22px] bg-white p-7 border border-[#e0e0e0] space-y-5">
                <div className="flex items-center justify-between border-b border-[#e0e0e0]/70 pb-3">
                  <div className="flex items-center gap-2">
                    <Wallet className="h-5 w-5 text-[#1d1d1f]" />
                    <h3 className="text-base font-semibold text-[#1d1d1f]">Pre-Fund Escrow Wallet</h3>
                  </div>
                  <button
                    onClick={() => setShowFundModal(false)}
                    className="h-8 w-8 rounded-full flex items-center justify-center text-stone-400 hover:text-stone-700 hover:bg-[#f5f5f7] active:scale-[0.95] transition-all"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <p className="text-xs text-stone-600 leading-relaxed">
                  Transfer funds to your dedicated account from any Nigerian bank (GTBank, Zenith, Kuda, OPay, Moniepoint) to top up your balance.
                </p>

                {/* Dedicated Account Card */}
                <div className="rounded-[16px] bg-[#1d1d1f] text-white p-5 space-y-3">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                    Dedicated Settlement Account
                  </span>
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div>
                      <span className="text-[10px] text-stone-400 block">Bank</span>
                      <span className="text-xs font-semibold text-white">{wallet?.virtualBankName || "Wema Bank"}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-stone-400 block">Account Number</span>
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-mono font-semibold text-white">
                          {wallet?.virtualAccountNumber || "9921401823"}
                        </span>
                        <button
                          onClick={() => handleCopyAccount(wallet?.virtualAccountNumber || "9921401823")}
                          className="text-stone-400 hover:text-white"
                        >
                          {isCopied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Simulated instant deposit */}
                <div className="rounded-[16px] border border-[#e0e0e0] bg-[#fafafc] p-4 space-y-3">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1d1d1f]">
                    <Sparkle weight="bold" className="h-4 w-4 text-brand-600" />
                    <span>Instant Test Deposit Mode</span>
                  </div>
                  <p className="text-[11px] text-stone-500">
                    Instantly credit your balance for testing:
                  </p>
                  <div className="flex gap-2">
                    <button
                      disabled={isFunding}
                      onClick={() => handleFundWallet(deficitKobo > 0 ? deficitKobo : 50000000)}
                      className="flex-1 rounded-full bg-brand-600 py-2.5 px-4 text-xs font-medium text-white hover:bg-brand-700 disabled:opacity-50 active:scale-[0.95] transition-all"
                    >
                      {isFunding ? "Funding..." : `Deposit Deficit: ${formatNaira(deficitKobo > 0 ? deficitKobo : 50000000)}`}
                    </button>
                    <button
                      disabled={isFunding}
                      onClick={() => handleFundWallet(100000000)}
                      className="rounded-full border border-[#d2d2d7] bg-white px-4 py-2.5 text-xs font-medium text-[#1d1d1f] hover:border-stone-400 active:scale-[0.95] transition-all"
                    >
                      +₦1M
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      );
}

      export default function CheckoutPage() {
  return (
      <Suspense fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f5f5f7]">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-600 border-t-transparent" />
        </div>
      }>
        <CheckoutContent />
      </Suspense>
      );
}
