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
import { Listing } from "@/lib/types";
import { formatNaira } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import { 
  getLiveListings, 
  getLiveListingById, 
  getLiveWallet, 
  createLiveEscrowPayment, 
  fundLiveWallet, 
  WalletData 
} from "@/lib/supabase/data";

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const itemId = searchParams?.get("item") || "";
  const { user, role, switchRole } = useAuth();

  const [listing, setListing] = useState<Listing | null>(null);
  const [wallet, setWallet] = useState<WalletData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Escrow state
  const [paymentStep, setPaymentStep] = useState<"review" | "pin_prompt" | "confirmed">("review");
  const [walletPin, setWalletPin] = useState("");
  const [pinError, setPinError] = useState("");
  const [isProcessingEscrow, setIsProcessingEscrow] = useState(false);
  const [confirmedOfferId, setConfirmedOfferId] = useState<string | null>(null);
  const [confirmedOtp, setConfirmedOtp] = useState<string | null>(null);

  // Fund Wallet Modal State
  const [showFundModal, setShowFundModal] = useState(false);
  const [fundAmount, setFundAmount] = useState("");
  const [isFunding, setIsFunding] = useState(false);
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    async function loadData() {
      setIsLoading(true);
      try {
        const itemPromise = itemId ? getLiveListingById(itemId) : getLiveListings().then(all => all?.[0] || null);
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
  }, [itemId, user?.id]);

  // RLS Gate for Guest
  if (role === "guest") {
    return (
      <div className="min-h-[calc(100vh-160px)] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-3xl border border-stone-200 bg-white p-8 text-center space-y-5 shadow-lg">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-100 text-brand-700">
            <Lock className="h-8 w-8" />
          </div>
          <div>
            <h2 className="text-xl font-black text-stone-900">
              Sign In to Complete Escrow Checkout
            </h2>
            <p className="text-xs text-stone-500 mt-1">
              You must be a registered and verified user to lock funds in protected wallet-to-wallet escrow.
            </p>
          </div>

          <div className="pt-2 space-y-2">
            <Link
              href="/login?redirect=/checkout"
              className="w-full inline-block rounded-xl bg-brand-700 py-3 text-xs font-bold text-white shadow-md hover:bg-brand-800 transition-colors"
            >
              Sign In to Your Account
            </Link>
            <button
              onClick={() => switchRole("verified_user")}
              className="w-full rounded-xl border border-stone-200 py-3 text-xs font-bold text-stone-700 hover:bg-stone-50 transition-colors"
            >
              Instant Test: Sign In as Verified Buyer
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 text-center space-y-4">
        <div className="h-8 w-48 bg-stone-100 rounded-xl mx-auto animate-pulse" />
        <div className="h-64 bg-stone-100 rounded-3xl animate-pulse" />
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center space-y-4">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-stone-100 text-stone-500">
          <WarningCircle className="h-8 w-8" />
        </div>
        <h2 className="text-xl font-black text-stone-900">No Item Selected for Checkout</h2>
        <p className="text-xs text-stone-500">
          Please select an inspected, verified item from the marketplace to proceed with protected escrow checkout.
        </p>
        <div className="pt-2">
          <Link
            href="/marketplace"
            className="inline-block rounded-xl bg-stone-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-brand-700 transition-colors shadow-xs"
          >
            Browse Marketplace
          </Link>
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

  // Top up / simulate funding buyer's wallet
  const handleFundWallet = async (amountToAddKobo: number) => {
    if (!user?.id) return;
    setIsFunding(true);
    try {
      const res = await fundLiveWallet(user.id, amountToAddKobo);
      if (res.success && res.newBalanceKobo !== undefined) {
        setWallet(prev => prev ? { ...prev, availableBalanceKobo: res.newBalanceKobo! } : null);
        setShowFundModal(false);
      }
    } catch (err) {
      console.error("Funding error:", err);
    } finally {
      setIsFunding(false);
    }
  };

  // Execute payment from buyer wallet to escrow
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
      setConfirmedOtp(res.otpCode || null);
      setPaymentStep("confirmed");

      // Update local wallet state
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

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Navigation */}
      <div className="flex items-center gap-2">
        <Link
          href="/marketplace"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-600 hover:text-stone-900 bg-white border border-stone-200 px-3 py-1.5 rounded-xl shadow-xs"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Marketplace</span>
        </Link>
      </div>

      {/* Header */}
      <div className="flex items-center justify-between border-b border-stone-200 pb-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-stone-900">
            Escrow Checkout &amp; Settlement
          </h1>
          <p className="text-xs text-stone-500">
            Wallet-to-Wallet Escrow Protocol • Physical 2-Factor Handover
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-brand-800 bg-brand-50 px-3 py-1 rounded-full border border-brand-200">
            🔒 Escrow Protected
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Main Column */}
        <div className="lg:col-span-7 space-y-6">
          {paymentStep === "review" && (
            <div className="space-y-6">
              {/* Inspection Location Notice (Seller location revealed AFTER payment) */}
              <div className="rounded-2xl border border-stone-200 bg-white p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-brand-700" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500">
                      Physical Inspection &amp; Handover Location
                    </h3>
                  </div>
                  <span className="text-[10px] font-bold uppercase bg-amber-100 text-amber-900 px-2 py-0.5 rounded">
                    Concealed for Safety
                  </span>
                </div>

                <div className="rounded-xl border border-dashed border-amber-300 bg-amber-50/60 p-4 space-y-1.5">
                  <div className="text-xs font-bold text-stone-900">
                    General Area: {listing.lga || "Ikeja"}, {listing.state || "Lagos State"}
                  </div>
                  <p className="text-[11px] text-stone-600 leading-relaxed">
                    Under Akube9ja security rules, the seller&apos;s verified physical address (house number and landmark) is <strong>revealed to you immediately after</strong> payment is locked in escrow.
                  </p>
                </div>
              </div>

              {/* Buyer Wallet Balance & Funding Status */}
              <div className="rounded-2xl border border-stone-200 bg-white p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Wallet weight="bold" className="h-4 w-4 text-brand-700" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500">
                      Payment Method: Escrow Wallet
                    </h3>
                  </div>
                  <button
                    onClick={() => setShowFundModal(true)}
                    className="text-xs font-bold text-brand-700 hover:text-brand-900 underline"
                  >
                    + Fund Wallet
                  </button>
                </div>

                <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-stone-500">Your Available Wallet Balance:</span>
                    <span className="font-mono text-base font-black text-stone-900">
                      {formatNaira(availableBalanceKobo)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-2 border-t border-stone-200">
                    <span className="text-stone-500">Required for Escrow:</span>
                    <span className="font-bold text-brand-800">{formatNaira(itemPriceKobo)}</span>
                  </div>

                  {isSufficientFunds ? (
                    <div className="flex items-center gap-2 rounded-lg bg-emerald-50 p-2.5 text-xs font-bold text-emerald-800 border border-emerald-200">
                      <CheckCircle weight="fill" className="h-4 w-4 shrink-0 text-emerald-600" />
                      <span>Sufficient balance. Funds will transfer safely into escrow lock.</span>
                    </div>
                  ) : (
                    <div className="rounded-lg bg-rose-50 p-3 space-y-2 border border-rose-200">
                      <div className="flex items-center gap-2 text-xs font-bold text-rose-800">
                        <WarningCircle weight="bold" className="h-4 w-4 shrink-0 text-rose-600" />
                        <span>Insufficient Wallet Balance. You need {formatNaira(deficitKobo)} more.</span>
                      </div>
                      <button
                        onClick={() => {
                          setFundAmount(Math.ceil(deficitKobo / 100).toString());
                          setShowFundModal(true);
                        }}
                        className="w-full rounded-xl bg-brand-700 py-2 text-xs font-bold text-white hover:bg-brand-800 shadow-xs"
                      >
                        Pre-fund Wallet Now ({formatNaira(deficitKobo)})
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Action Button */}
              <button
                disabled={!isSufficientFunds}
                onClick={() => setPaymentStep("pin_prompt")}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-brand-700 py-3.5 text-xs font-bold text-white shadow-md hover:bg-brand-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <span>Authorize Escrow Lock (Sign with PIN)</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* STEP 2: WALLET PIN PROMPT */}
          {paymentStep === "pin_prompt" && (
            <div className="rounded-2xl border border-brand-200 bg-white p-6 sm:p-8 space-y-6 shadow-sm">
              <div className="text-center space-y-2">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-100 text-brand-700">
                  <Lock className="h-7 w-7" />
                </div>
                <h2 className="text-xl font-black text-stone-900">
                  Enter Your 4-Digit Wallet PIN
                </h2>
                <p className="text-xs text-stone-500 max-w-sm mx-auto">
                  Authorizing wallet transfer of <strong>{formatNaira(itemPriceKobo)}</strong> into Akube9ja escrow protection.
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
                  className="w-full text-center text-3xl font-mono font-black tracking-widest rounded-2xl border-2 border-stone-300 py-3 text-stone-900 focus:border-brand-700 focus:outline-none"
                />

                <p className="text-[11px] text-stone-400 text-center">
                  Default Demo PIN: <strong className="font-mono text-stone-700">1234</strong>
                </p>

                {pinError && (
                  <div className="rounded-xl bg-rose-50 border border-rose-200 p-2.5 text-xs text-rose-700 font-bold text-center">
                    {pinError}
                  </div>
                )}

                <div className="flex items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setPaymentStep("review")}
                    className="w-1/3 rounded-xl border border-stone-200 py-3 text-xs font-bold text-stone-600 hover:bg-stone-50"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={walletPin.length !== 4 || isProcessingEscrow}
                    className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-brand-700 py-3 text-xs font-bold text-white hover:bg-brand-800 disabled:opacity-40 transition-colors shadow-sm"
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

          {/* STEP 3: PAYMENT CONFIRMED & SELLER LOCATION REVEALED */}
          {paymentStep === "confirmed" && (
            <div className="rounded-3xl border border-emerald-200 bg-white p-6 sm:p-8 space-y-6 shadow-sm">
              <div className="text-center space-y-2">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                  <CheckCircle weight="fill" className="h-8 w-8" />
                </div>
                <h2 className="text-xl font-black text-stone-900">
                  Escrow Funds Locked Successfully!
                </h2>
                <p className="text-xs text-stone-500">
                  {formatNaira(itemPriceKobo)} is held safely in escrow. The seller has been notified to meet.
                </p>
              </div>

              {/* REVEALED SELLER ADDRESS */}
              <div className="rounded-2xl border-2 border-emerald-600 bg-emerald-50/50 p-5 space-y-3">
                <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-emerald-900">
                  <MapPin className="h-4 w-4 text-emerald-700" />
                  <span>Seller&apos;s Verified Handover Address (Unlocked)</span>
                </div>

                <div className="bg-white rounded-xl border border-emerald-200 p-4 space-y-1">
                  <div className="text-sm font-black text-stone-900">
                    {listing.seller.address?.houseNumber || "Block 4, Flat B"}
                  </div>
                  <div className="text-xs text-stone-600">
                    {listing.seller.address?.landmark ? `Landmark: ${listing.seller.address.landmark}` : "Behind Slot Tech Hub"}
                  </div>
                  <div className="text-xs font-bold text-stone-800">
                    {listing.seller.location}, {listing.seller.state}
                  </div>
                </div>

                <p className="text-[11px] text-emerald-800 leading-relaxed">
                  Proceed to this verified location to inspect, power on, and test the item with <strong>{listing.seller.name}</strong>.
                </p>
              </div>

              {/* 6-DIGIT OTP DISPLAY */}
              <div className="rounded-2xl border border-brand-200 bg-brand-50/60 p-5 text-center space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                  Your Single-Use Collection Handshake OTP
                </span>
                <div className="text-4xl font-mono font-black tracking-widest text-brand-900">
                  {confirmedOtp || "849203"}
                </div>
                <p className="text-xs text-stone-600 max-w-sm mx-auto">
                  Only read this code to {listing.seller.name} AFTER you have physically verified the condition and accessories.
                </p>
              </div>

              <div className="pt-2">
                <Link
                  href={confirmedOfferId ? `/collection?offer=${confirmedOfferId}` : "/collection"}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-brand-700 py-3.5 text-xs font-bold text-white shadow-md hover:bg-brand-800 transition-colors"
                >
                  <span>Open Collection Handshake Terminal</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Right Rail: Order Summary */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-3xl border border-stone-200 bg-white p-6 space-y-5 shadow-xs">
            <h3 className="text-xs font-bold uppercase tracking-wider text-stone-400">
              Order Summary
            </h3>

            <div className="flex items-start gap-4">
              <div className="relative h-20 w-20 rounded-2xl overflow-hidden bg-stone-100 border border-stone-200 shrink-0">
                <img
                  src={listing.images[0]}
                  alt={listing.title}
                  className="h-full w-full object-cover"
                />
              </div>
              <div>
                <h4 className="text-sm font-bold text-stone-900 line-clamp-2">
                  {listing.title}
                </h4>
                <div className="mt-1 flex items-center gap-2">
                  <span className="text-[10px] font-bold text-stone-600 bg-stone-100 px-2 py-0.5 rounded">
                    {listing.condition}
                  </span>
                  <span className="text-xs text-stone-400">&bull;</span>
                  <span className="text-xs text-stone-500">{listing.seller.name}</span>
                </div>
              </div>
            </div>

            <div className="border-t border-stone-100 pt-4 space-y-2.5 text-xs">
              <div className="flex justify-between text-stone-600">
                <span>Agreed Escrow Value</span>
                <span className="font-bold text-stone-900">{formatNaira(itemPriceKobo)}</span>
              </div>
              <div className="flex justify-between text-stone-600">
                <span>Buyer Protection Fee</span>
                <span className="font-bold text-emerald-700">FREE</span>
              </div>
              <div className="flex justify-between text-stone-600">
                <span>Physical Handover Protocol</span>
                <span className="font-bold text-stone-900">2-Factor OTP</span>
              </div>

              <div className="border-t border-stone-100 pt-3 flex justify-between text-sm font-black text-stone-900">
                <span>Total Escrow Lock</span>
                <span className="text-base text-brand-800">{formatNaira(itemPriceKobo)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* FUND WALLET MODAL */}
      {showFundModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/60 p-4 backdrop-blur-xs animate-in fade-in">
          <div className="relative w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-stone-200 space-y-5">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <div className="flex items-center gap-2">
                <Wallet className="h-5 w-5 text-brand-700" />
                <h3 className="text-sm font-black text-stone-900">Pre-Fund Escrow Wallet</h3>
              </div>
              <button
                onClick={() => setShowFundModal(false)}
                className="rounded-full p-1 text-stone-400 hover:bg-stone-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="text-xs text-stone-600 leading-relaxed">
              Transfer funds into your dedicated settlement account from any Nigerian bank (GTBank, Zenith, Kuda, OPay, Moniepoint) to instantly top up your balance.
            </p>

            {/* Dedicated Account Card */}
            <div className="rounded-2xl bg-stone-900 text-white p-4 space-y-3">
              <span className="text-[10px] font-bold uppercase tracking-wider text-brand-300">
                Your Dedicated Deposit Account
              </span>
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <span className="text-[10px] text-stone-400 block">Bank Name</span>
                  <span className="text-xs font-bold text-white">{wallet?.virtualBankName || "Wema Bank"}</span>
                </div>
                <div>
                  <span className="text-[10px] text-stone-400 block">Account Number</span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-mono font-black text-white">
                      {wallet?.virtualAccountNumber || "9921401823"}
                    </span>
                    <button
                      onClick={() => handleCopyAccount(wallet?.virtualAccountNumber || "9921401823")}
                      className="text-stone-300 hover:text-white"
                    >
                      {isCopied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Simulated instant deposit for testing */}
            <div className="rounded-2xl border border-brand-200 bg-brand-50/60 p-4 space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-brand-950">
                <Sparkle weight="bold" className="h-4 w-4 text-brand-700" />
                <span>Simulate Instant Deposit (No Payment Key Mode)</span>
              </div>
              <p className="text-[11px] text-stone-600">
                Instantly deposit the needed amount to test the wallet-to-wallet checkout flow:
              </p>
              <div className="flex gap-2">
                <button
                  disabled={isFunding}
                  onClick={() => handleFundWallet(deficitKobo > 0 ? deficitKobo : 50000000)}
                  className="flex-1 rounded-xl bg-brand-700 py-2.5 text-xs font-bold text-white hover:bg-brand-800 disabled:opacity-50 transition-colors shadow-xs"
                >
                  {isFunding ? "Funding..." : `Top Up Exact Needed: ${formatNaira(deficitKobo > 0 ? deficitKobo : 50000000)}`}
                </button>
                <button
                  disabled={isFunding}
                  onClick={() => handleFundWallet(100000000)}
                  className="rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-xs font-bold text-stone-700 hover:bg-stone-50"
                >
                  +₦1M
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-700 border-t-transparent" />
      </div>
    }>
      <CheckoutContent />
    </Suspense>
  );
}
