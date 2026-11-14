"use client";

import { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { 
  ShieldCheck, 
  Lock, 
  MapPin, 
  Buildings, 
  Copy, 
  CheckCircle, 
  ArrowRight,
  ArrowLeft,
  Clock,
  WarningCircle
} from "@phosphor-icons/react";
import { Listing } from "@/lib/types";
import { formatNaira } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import { getLiveListings, getLiveListingById } from "@/lib/supabase/data";

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const itemId = searchParams?.get("item") || "";
  const { user, role, switchRole } = useAuth();

  const [listing, setListing] = useState<Listing | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [paymentStep, setPaymentStep] = useState<"review" | "virtual_account" | "confirmed">("review");
  const [selectedHub, setSelectedHub] = useState("hub-ikeja");
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    async function loadItem() {
      setIsLoading(true);
      try {
        if (itemId) {
          const item = await getLiveListingById(itemId);
          setListing(item);
        } else {
          const all = await getLiveListings();
          setListing(all && all.length > 0 ? all[0] : null);
        }
      } catch (err) {
        console.error("Error loading checkout listing:", err);
        setListing(null);
      } finally {
        setIsLoading(false);
      }
    }
    loadItem();
  }, [itemId]);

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
              You must be a registered and verified user to lock funds in a protected payment account.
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

  // Virtual account details
  const virtualAccount = {
    bankName: "Wema Bank",
    accountNumber: "7820194821",
    accountName: `Akube9ja Settlement / ${listing.id.toUpperCase()}`,
    amountNaira: listing.priceKobo / 100,
    expiresIn: "29:45 mins",
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleSimulatePayment = () => {
    setPaymentStep("confirmed");
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* In-app navigation for mobile / iOS devices */}
      <div className="flex items-center gap-2">
        <Link
          href="/marketplace"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-600 hover:text-stone-900 bg-white border border-stone-200 px-3 py-1.5 rounded-xl shadow-xs"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Marketplace</span>
        </Link>
      </div>

      {/* Step Indicator (Figma 2:1734 Navigation) */}
      <div className="flex items-center justify-between border-b border-stone-200 pb-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-stone-900">
            Escrow Checkout &amp; Settlement
          </h1>
          <p className="text-xs text-stone-500">
            Transaction Reference: <span className="font-mono font-bold text-stone-700">TX-90214</span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-brand-800 bg-brand-50 px-3 py-1 rounded-full border border-brand-200">
            Escrow Secured
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Main Process */}
        <div className="lg:col-span-7 space-y-6">
          {paymentStep === "review" && (
            <div className="space-y-6">
              {/* Pickup / Safe Meetup Hub (Figma 2:1969 Shipping Addresses) */}
              <div className="rounded-2xl border border-stone-200 bg-white p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-brand-700" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500">
                      Select Inspection &amp; Meetup Hub
                    </h3>
                  </div>
                  <span className="text-[11px] font-bold text-brand-700">Public Location</span>
                </div>

                <div className="space-y-3">
                  {[
                    {
                      id: "hub-ikeja",
                      name: "Ikeja City Mall (Public Food Court)",
                      address: "Alausa, Ikeja, Lagos State",
                      time: "Recommended safe exchange point with CCTV",
                    },
                    {
                      id: "hub-lekki",
                      name: "Admiralty Mall Public Hub",
                      address: "Admiralty Way, Lekki Phase 1, Lagos",
                      time: "Available 9:00 AM - 6:00 PM Daily",
                    },
                  ].map((hub) => (
                    <label
                      key={hub.id}
                      className={`flex items-start gap-3 rounded-xl border p-4 cursor-pointer transition-all ${
                        selectedHub === hub.id
                          ? "border-brand-700 bg-brand-50/50 ring-1 ring-brand-700"
                          : "border-stone-200 hover:bg-stone-50"
                      }`}
                    >
                      <input
                        type="radio"
                        name="hub"
                        checked={selectedHub === hub.id}
                        onChange={() => setSelectedHub(hub.id)}
                        className="mt-1 accent-brand-700"
                      />
                      <div className="flex-1">
                        <div className="text-xs font-bold text-stone-900">{hub.name}</div>
                        <div className="text-xs text-stone-500">{hub.address}</div>
                        <div className="text-[11px] text-brand-700 font-medium mt-1">{hub.time}</div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              {/* Payment Method Selector */}
              <div className="rounded-2xl border border-stone-200 bg-white p-5 space-y-4">
                <div className="flex items-center gap-2">
                  <Buildings weight="bold" className="h-4 w-4 text-brand-700" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500">
                    Payment Method
                  </h3>
                </div>

                <div className="rounded-xl border-2 border-brand-700 bg-brand-50/30 p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="h-3 w-3 rounded-full bg-brand-700" />
                      <span className="text-xs font-bold text-stone-900">
                        Dedicated NGN Protected Account
                      </span>
                    </div>
                    <span className="text-[10px] font-bold bg-brand-100 text-brand-800 px-2 py-0.5 rounded">
                      Zero Transfer Fee
                    </span>
                  </div>
                  <p className="mt-2 text-[11px] text-stone-600 leading-relaxed">
                    A unique temporary virtual account is created specifically for this order. Deposit from your bank app (GTB, Kuda, Zenith, Moniepoint, etc.). Funds are locked until physical collection.
                  </p>
                </div>
              </div>

              <button
                onClick={() => setPaymentStep("virtual_account")}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-brand-700 py-3.5 text-xs font-bold text-white shadow-md hover:bg-brand-800 transition-colors"
              >
                <span>Generate Protected Virtual Account</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}

          {paymentStep === "virtual_account" && (
            <div className="rounded-2xl border border-brand-200 bg-white p-6 space-y-6 shadow-sm">
              <div className="border-b border-stone-100 pb-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-stone-900">
                    Transfer to Protected Settlement Account
                  </h3>
                  <span className="flex items-center gap-1 text-xs font-bold text-terracotta">
                    <Clock className="h-3.5 w-3.5" /> {virtualAccount.expiresIn}
                  </span>
                </div>
                <p className="text-xs text-stone-500 mt-1">
                  Use your bank mobile app or USSD to transfer the exact amount below.
                </p>
              </div>

              {/* Account Details Box */}
              <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-stone-500">Bank Name</span>
                  <span className="text-xs font-bold text-stone-900">{virtualAccount.bankName}</span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-xs text-stone-500">Account Number</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-base font-black text-stone-900">
                      {virtualAccount.accountNumber}
                    </span>
                    <button
                      onClick={() => copyToClipboard(virtualAccount.accountNumber)}
                      className="rounded p-1 text-stone-400 hover:text-stone-700 transition-colors"
                      title="Copy account number"
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-xs text-stone-500">Account Name</span>
                  <span className="text-xs font-bold text-stone-900">{virtualAccount.accountName}</span>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-stone-200">
                  <span className="text-xs font-bold text-stone-900">Exact Amount</span>
                  <span className="text-lg font-black text-brand-700">
                    ₦{virtualAccount.amountNaira.toLocaleString("en-NG")}
                  </span>
                </div>
              </div>

              {isCopied && (
                <div className="text-center text-xs font-bold text-brand-700">
                  ✓ Account number copied to clipboard!
                </div>
              )}

              {/* Simulated webhook button */}
              <div className="pt-2 space-y-2">
                <button
                  onClick={handleSimulatePayment}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-brand-700 py-3.5 text-xs font-bold text-white shadow-md hover:bg-brand-800 transition-colors"
                >
                  <CheckCircle weight="fill" className="h-4 w-4" />
                  <span>I Have Made This Transfer (Simulate Webhook)</span>
                </button>
                <p className="text-center text-[11px] text-stone-400">
                  Incoming transfers are automatically verified within seconds.
                </p>
              </div>
            </div>
          )}

          {paymentStep === "confirmed" && (
            <div className="rounded-2xl border border-emerald-200 bg-white p-8 text-center space-y-5 shadow-sm">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <CheckCircle weight="fill" className="h-8 w-8" />
              </div>
              <div>
                <h3 className="text-lg font-black text-stone-900">
                  Payment Received &amp; Locked in Escrow!
                </h3>
                <p className="text-xs text-stone-500 mt-1 max-w-md mx-auto">
                  Your funds are safeguarded. The seller ({listing.seller.name}) has been notified to bring the item to Ikeja City Mall for your inspection.
                </p>
              </div>

              <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 text-xs text-stone-700 space-y-2 max-w-sm mx-auto">
                <div className="flex justify-between">
                  <span className="text-stone-400">Transaction Status:</span>
                  <span className="font-bold text-brand-700">AWAITING_COLLECTION</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-400">Escrow Hold Reference:</span>
                  <span className="font-mono font-bold">ESCROW-LOCK-TX-90214</span>
                </div>
              </div>

              <div className="pt-3">
                <Link
                  href="/collection"
                  className="inline-flex items-center gap-2 rounded-xl bg-stone-900 px-6 py-3 text-xs font-bold text-white hover:bg-brand-700 transition-colors"
                >
                  <span>Go to Collection &amp; OTP Portal</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Right: Order Summary (Figma 2:1516 & 2:1734) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl border border-stone-200 bg-white p-5 space-y-4 shadow-sm">
            <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500">
              Order Breakdown
            </h3>

            {/* Item Card */}
            <div className="flex gap-3 pb-4 border-b border-stone-100">
              <div className="relative h-16 w-16 rounded-xl overflow-hidden bg-stone-100 shrink-0">
                <img
                  src={listing.images[0]}
                  alt={listing.title}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-xs font-bold text-stone-900 line-clamp-2">
                  {listing.title}
                </h4>
                <div className="text-[11px] text-stone-400 mt-1">
                  Condition: <span className="font-semibold text-stone-700">{listing.condition}</span>
                </div>
                <div className="text-xs font-black text-stone-900 mt-1">
                  {formatNaira(listing.priceKobo)}
                </div>
              </div>
            </div>

            {/* Calculations (PRD Section 7.1) */}
            <div className="space-y-2 text-xs">
              <div className="flex justify-between text-stone-600">
                <span>Item Subtotal:</span>
                <span className="font-semibold text-stone-900">
                  {formatNaira(listing.priceKobo)}
                </span>
              </div>
              <div className="flex justify-between text-stone-600">
                <span>Escrow Protection Fee:</span>
                <span className="font-bold text-brand-700">FREE (₦0)</span>
              </div>
              <div className="flex justify-between text-stone-400 text-[11px]">
                <span>Platform Commission (Deducted from Seller 10%):</span>
                <span>-{formatNaira(listing.priceKobo * 0.1)}</span>
              </div>
              <div className="flex justify-between pt-3 border-t border-stone-200 text-sm font-black text-stone-900">
                <span>Total Amount to Pay:</span>
                <span className="text-base text-brand-700">
                  {formatNaira(listing.priceKobo)}
                </span>
              </div>
            </div>
          </div>

          {/* Escrow Guarantee Pill */}
          <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4 flex items-start gap-3">
            <Lock className="h-5 w-5 text-brand-700 shrink-0 mt-0.5" />
            <div className="text-xs text-stone-600 leading-relaxed">
              <span className="font-bold text-stone-900">Buyer Protection Standard:</span>{" "}
              If the item is broken or not as described, you can refuse the collection. Your funds will be returned from escrow without penalty.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={
      <div className="mx-auto max-w-5xl px-4 py-16 text-center space-y-4">
        <div className="h-8 w-48 bg-stone-100 rounded-xl mx-auto animate-pulse" />
        <div className="h-64 bg-stone-100 rounded-3xl animate-pulse" />
      </div>
    }>
      <CheckoutContent />
    </Suspense>
  );
}

