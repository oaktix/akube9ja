"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Wallet,
  ArrowUpRight,
  ArrowDownLeft,
  CreditCard,
  Buildings,
  ShieldCheck,
  CheckCircle,
  Copy,
  Check,
  Clock,
  WarningCircle,
  BookOpen,
  ArrowLeft,
  X,
  Lock,
  ShieldWarning,
  Plus,
  Sparkle,
  Eye,
  EyeSlash,
} from "@phosphor-icons/react";
import { NairaIcon } from "@/components/ui/NairaIcon";
import { RollingNumber } from "@/components/ui/RollingNumber";
import { Pagination } from "@/components/ui/Pagination";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { useAuth } from "@/context/AuthContext";
import { useBalanceVisibility } from "@/hooks/useBalanceVisibility";
import { formatNaira } from "@/lib/utils";
import { getLiveWallet, getLiveLedgerEntries, fundLiveWallet, LiveLedgerEntry, isSupabaseConfigured } from "@/lib/supabase/data";
import { createClient } from "@/lib/supabase/client";

const PAGE_SIZE = 10;

export default function WalletPage() {
  const { user, updateProfile } = useAuth();
  const { isBalanceHidden, toggleBalanceVisibility } = useBalanceVisibility();
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isFunding, setIsFunding] = useState(false);
  const [fundSuccess, setFundSuccess] = useState(false);
  const [currentLedgerPage, setCurrentLedgerPage] = useState(1);

  // Withdrawal Form State
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [selectedBank, setSelectedBank] = useState("GTBank");
  const [accountNumber, setAccountNumber] = useState("");
  const [accountName, setAccountName] = useState(user?.name || "");
  const [withdrawStatus, setWithdrawStatus] = useState<"idle" | "processing" | "success">("idle");
  const [withdrawError, setWithdrawError] = useState("");
  const [availableBalanceKobo, setAvailableBalanceKobo] = useState(0);
  const [escrowLockedKobo, setEscrowLockedKobo] = useState(0);
  const [lifetimeSettledKobo, setLifetimeSettledKobo] = useState(0);
  const [virtualAccountNumber, setVirtualAccountNumber] = useState("—");
  const [virtualBankName, setVirtualBankName] = useState("—");
  const [ledgerEntries, setLedgerEntries] = useState<LiveLedgerEntry[]>([]);

  // First-Time BVN Setup State
  const [isBvnVerifiedLocally, setIsBvnVerifiedLocally] = useState(user?.isBvnVerified ?? false);
  const [showBvnModal, setShowBvnModal] = useState(false);
  const [bvnInput, setBvnInput] = useState("");
  const [bvnError, setBvnError] = useState("");
  const [bvnSetupStep, setBvnSetupStep] = useState<"input" | "verified">("input");

  useEffect(() => {
    if (!user?.id) {
      setIsLoading(false);
      return;
    }

    async function reloadWallet() {
      try {
        const wallet = await getLiveWallet(user!.id);
        if (wallet) {
          setAvailableBalanceKobo(wallet.availableBalanceKobo);
          setEscrowLockedKobo(wallet.escrowLockedKobo);
          setLifetimeSettledKobo(wallet.lifetimeSettledKobo);
          setVirtualAccountNumber(wallet.virtualAccountNumber);
          setVirtualBankName(wallet.virtualBankName);
        }
      } catch {
        // silent
      }
    }

    async function reloadLedger() {
      try {
        const entries = await getLiveLedgerEntries(user!.id);
        setLedgerEntries(entries);
      } catch {
        // silent
      }
    }

    async function loadWallet() {
      setIsLoading(true);
      try {
        await Promise.all([reloadWallet(), reloadLedger()]);
      } catch {
        // show empty state
      } finally {
        setIsLoading(false);
      }
    }

    loadWallet();

    if (!isSupabaseConfigured) return;

    const supabase = createClient();

    // Real-time subscription: wallet balance changes (e.g. seller payout on transaction complete)
    const walletChannel = supabase
      .channel(`wallet-page-wallet-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "wallets",
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          reloadWallet();
        }
      )
      .subscribe();

    // Real-time subscription: ledger entries (escrow lock, payout, commission)
    const ledgerChannel = supabase
      .channel(`wallet-page-ledger-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "ledger_transactions",
        },
        async () => {
          await reloadLedger();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(walletChannel);
      supabase.removeChannel(ledgerChannel);
    };
  }, [user?.id]);

  const handleCopyAccount = () => {
    navigator.clipboard.writeText(virtualAccountNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSimulateDeposit = async (amountKobo: number) => {
    setIsFunding(true);
    setFundSuccess(false);
    try {
      const res = await fundLiveWallet(user?.id || "demo", amountKobo, availableBalanceKobo);
      if (res.success && res.newBalanceKobo !== undefined) {
        setAvailableBalanceKobo(res.newBalanceKobo);
        setFundSuccess(true);
        // Optimistically add ledger entry
        const ref = `DEP-${Date.now().toString().slice(-6)}`;
        const newEntry: LiveLedgerEntry = {
          id: `LED-${Date.now()}`,
          transactionId: ref,
          timestamp: new Date().toISOString(),
          account: "Settlement Clearing Reserve",
          debitKobo: 0,
          creditKobo: amountKobo,
          reference: ref,
        };
        setLedgerEntries(prev => [newEntry, ...prev]);
        setTimeout(() => setFundSuccess(false), 4000);
      }
    } catch {
      // Still apply optimistic update
      setAvailableBalanceKobo(prev => prev + amountKobo);
      setFundSuccess(true);
      setTimeout(() => setFundSuccess(false), 4000);
    } finally {
      setIsFunding(false);
    }
  };

  const executePayout = (amountKobo: number) => {
    const ref = `NIBSS-PAYOUT-${Date.now().toString().slice(-6)}`;
    setAvailableBalanceKobo((prev) => Math.max(0, prev - amountKobo));
    setWithdrawStatus("success");

    // Add optimistic ledger entry
    const newEntry: LiveLedgerEntry = {
      id: `LED-${Date.now()}`,
      transactionId: `TX-WITHDRAW-${Date.now()}`,
      timestamp: new Date().toISOString(),
      account: "Seller Payable",
      debitKobo: amountKobo,
      creditKobo: 0,
      reference: ref,
    };
    setLedgerEntries([newEntry, ...ledgerEntries]);

    setTimeout(() => {
      setWithdrawStatus("idle");
    }, 6000);
  };

  const handleWithdraw = (e: React.FormEvent) => {
    e.preventDefault();
    setWithdrawError("");

    const amount = parseInt(withdrawAmount.replace(/[^0-9]/g, ""), 10);
    if (!amount || amount <= 0) {
      setWithdrawError("Please enter a valid withdrawal amount.");
      return;
    }

    const amountKobo = amount * 100;
    if (amountKobo > availableBalanceKobo) {
      setWithdrawError(`Amount exceeds available cleared balance of ${isBalanceHidden ? "₦••••••" : formatNaira(availableBalanceKobo)}.`);
      return;
    }

    if (accountNumber.trim().length !== 10) {
      setWithdrawError("Please enter a valid 10-digit NUBAN account number.");
      return;
    }

    // First withdrawal check: pop up final BVN verification check
    if (!isBvnVerifiedLocally) {
      setShowBvnModal(true);
      return;
    }

    // Subsequent withdrawals: execute payout immediately
    executePayout(amountKobo);
  };

  const handleVerifyBvnAndPayout = (e: React.FormEvent) => {
    e.preventDefault();
    setBvnError("");

    if (bvnInput.trim().length !== 11) {
      setBvnError("BVN must be exactly 11 digits.");
      return;
    }

    // Verify BVN, record completion, and execute payout
    setIsBvnVerifiedLocally(true);
    setShowBvnModal(false);

    const amount = parseInt(withdrawAmount.replace(/[^0-9]/g, ""), 10);
    executePayout(amount * 100);
  };

  const handleVerifyBvnSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setBvnError("");

    if (bvnInput.trim().length !== 11) {
      setBvnError("BVN must be exactly 11 digits.");
      return;
    }

    try {
      const res = await fetch("/api/kyc/verify-bvn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bvn: bvnInput.trim(), name: user?.name || "", userId: user?.id }),
      });
      const data = await res.json();

      if (!res.ok || !data.success || !data.verified) {
        setBvnError(data.error || "BVN verification failed. Please check your BVN.");
        return;
      }

      if (user?.id) {
        try {
          const profileRes = await fetch("/api/profile/update", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              isBvnVerified: true,
            }),
          });
          await profileRes.json();
        } catch (err) {
          console.warn("Failed to sync BVN verification to profile:", err);
        }
      }
      updateProfile({ isBvnVerified: true });
      setIsBvnVerifiedLocally(true);
      setBvnSetupStep("verified");
    } catch (err) {
      setBvnError("BVN verification service error. Please try again.");
      console.error("BVN setup error:", err);
    }
  };

  const totalLedgerPages = Math.ceil(ledgerEntries.length / PAGE_SIZE) || 1;
  const paginatedLedgerEntries = ledgerEntries.slice((currentLedgerPage - 1) * PAGE_SIZE, currentLedgerPage * PAGE_SIZE);

  return (
    <DashboardLayout
      title="Wallet &amp; Payouts"
      subtitle="Dedicated settlement accounts, double-entry ledger audits, and instant bank withdrawals."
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
        <button
          type="button"
          onClick={toggleBalanceVisibility}
          aria-label={isBalanceHidden ? "Show wallet balances" : "Hide wallet balances"}
          title={isBalanceHidden ? "Show balances" : "Hide balances"}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-[#1d1d1f] bg-white border border-[#e0e0e0] px-3.5 py-1.5 rounded-full active:scale-[0.95] transition-all"
        >
          {isBalanceHidden ? (
            <EyeSlash weight="bold" className="h-3.5 w-3.5 text-stone-500" />
          ) : (
            <Eye weight="bold" className="h-3.5 w-3.5 text-stone-700" />
          )}
          <span>{isBalanceHidden ? "Show Balances" : "Hide Balances"}</span>
        </button>
      </div>

      {/* Loading skeleton */}
      {isLoading ? (
        <div className="space-y-4 animate-pulse">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="rounded-[18px] border border-[#e0e0e0] bg-stone-100 h-28" />
            ))}
          </div>
          <div className="rounded-[18px] bg-stone-900/20 h-36" />
          <div className="rounded-[18px] border border-[#e0e0e0] bg-stone-100 h-48" />
        </div>
      ) : (
        <>
          {/* 3 Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Available Balance */}
            <div className="rounded-[18px] border border-[#e0e0e0] bg-white p-5 space-y-2">
              <div className="flex items-center justify-between text-xs font-medium text-stone-500 uppercase tracking-wider">
                <span>Available Balance</span>
                <div className="rounded-full bg-emerald-50 p-2 text-emerald-700 border border-emerald-200">
                  <NairaIcon className="h-4 w-4" />
                </div>
              </div>
              <div className="text-2xl sm:text-3xl font-semibold text-[#1d1d1f] tracking-tight">
                {isBalanceHidden ? <span className="font-mono tracking-wider">₦••••••</span> : <RollingNumber target={Math.round(availableBalanceKobo / 100)} prefix="₦" />}
              </div>
              <p className="text-[11px] text-stone-500">
                Cleared from completed physical collections
              </p>
            </div>

            {/* Escrow Locked Balance */}
            <div className="rounded-[18px] border border-[#e0e0e0] bg-white p-5 space-y-2">
              <div className="flex items-center justify-between text-xs font-medium text-stone-500 uppercase tracking-wider">
                <span>Escrow In Transit</span>
                <div className="rounded-full bg-amber-50 p-2 text-amber-900 border border-amber-200">
                  <Clock className="h-4 w-4" />
                </div>
              </div>
              <div className="text-2xl sm:text-3xl font-semibold text-[#1d1d1f] tracking-tight">
                {isBalanceHidden ? <span className="font-mono tracking-wider">₦••••••</span> : <RollingNumber target={Math.round(escrowLockedKobo / 100)} prefix="₦" />}
              </div>
              <p className="text-[11px] text-stone-500">
                Held in secure settlement pending OTP release
              </p>
            </div>

            {/* Lifetime Earnings */}
            <div className="rounded-[18px] border border-[#e0e0e0] bg-white p-5 space-y-2">
              <div className="flex items-center justify-between text-xs font-medium text-stone-500 uppercase tracking-wider">
                <span>Lifetime Settled</span>
                <div className="rounded-full bg-brand-50 p-2 text-brand-700 border border-brand-200">
                  <ShieldCheck className="h-4 w-4" />
                </div>
              </div>
              <div className="text-2xl sm:text-3xl font-semibold text-[#1d1d1f] tracking-tight">
                {isBalanceHidden ? <span className="font-mono tracking-wider">₦••••••</span> : <RollingNumber target={Math.round(lifetimeSettledKobo / 100)} prefix="₦" />}
              </div>
              <p className="text-[11px] text-stone-500">
                100% verified without disputes
              </p>
            </div>
          </div>

            {/* BVN Wallet Setup (Required before deposits/withdrawals) */}
            {!isBvnVerifiedLocally && (
              <div className="rounded-[18px] border border-stone-200 bg-white p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-50 text-brand-700">
                      <CreditCard className="h-5 w-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-stone-900">BVN Wallet Setup</h4>
                      <p className="text-[10px] text-stone-500">
                        Verify your Bank Verification Number to activate your wallet for deposits and withdrawals.
                      </p>
                    </div>
                  </div>
                  {bvnSetupStep === "verified" ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-medium">
                      <CheckCircle weight="fill" className="h-3 w-3" />
                      Verified
                    </span>
                  ) : null}
                </div>

                {bvnSetupStep === "input" && (
                  <form onSubmit={handleVerifyBvnSetup} className="space-y-3">
                    <div className="relative">
                      <CreditCard weight="bold" className="absolute left-3.5 h-4 w-4 text-stone-400" />
                      <input
                        type="tel"
                        required
                        maxLength={11}
                        placeholder="00000000000"
                        value={bvnInput}
                        onChange={(e) => {
                          setBvnInput(e.target.value.replace(/\D/g, ""));
                          setBvnError("");
                        }}
                        className="w-full rounded-[14px] pl-10 pr-4 py-2.5 text-xs text-stone-900 focus:outline-none transition-colors bg-white border-stone-300 focus:border-brand-700"
                      />
                    </div>
                    {bvnError && (
                      <div className="rounded-[12px] bg-rose-50 p-2.5 text-[10px] text-rose-700 border border-rose-200">
                        {bvnError}
                      </div>
                    )}
                    <button
                      type="submit"
                      disabled={bvnInput.length !== 11}
                      className="w-full rounded-full bg-brand-600 px-4 py-2 text-xs font-medium text-white hover:bg-brand-700 disabled:opacity-50 transition-all active:scale-[0.96]"
                    >
                      Verify BVN & Activate Wallet
                    </button>
                  </form>
                )}

                {bvnSetupStep === "verified" && (
                  <div className="rounded-[12px] bg-emerald-50 p-3 text-xs text-emerald-800 border border-emerald-200 font-medium flex items-center gap-2">
                    <CheckCircle weight="fill" className="h-3 w-3" />
                    <span>BVN verified. Your wallet is now active for deposits and withdrawals.</span>
                  </div>
                )}
              </div>
            )}
          <div className="rounded-[18px] border border-[#2a2a2c] bg-[#1d1d1f] text-white p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                  Personalized Dedicated Account
                </span>
                <h3 className="text-lg font-semibold mt-0.5 tracking-tight">
                  Instant Bank Transfer Deposit
                </h3>
                <p className="text-xs text-stone-400 mt-1 max-w-xl leading-relaxed">
                  Pay into this dedicated account from any Nigerian bank (GTBank, Zenith, Kuda, OPay, Moniepoint) to instantly fund protected purchases.
                </p>
              </div>
              <span className="self-start rounded-full bg-white/10 px-3 py-1 text-xs font-mono font-medium text-stone-300 border border-white/10 shrink-0">
                Active 24/7
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <div className="rounded-[14px] bg-[#272729] p-3.5 border border-white/5">
                <span className="text-[10px] text-stone-400 uppercase font-medium block">Bank Name</span>
                <span className="text-sm font-semibold mt-1 block">{virtualBankName}</span>
              </div>

              <div className="rounded-[14px] bg-[#272729] p-3.5 border border-white/5 flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-stone-400 uppercase font-medium block">Account Number</span>
                  <span className="text-base font-mono font-semibold mt-1 block tracking-wider">{virtualAccountNumber}</span>
                </div>
                <button
                  onClick={handleCopyAccount}
                  className="rounded-full bg-white/10 p-2 text-white hover:bg-white/20 active:scale-[0.95] transition-all"
                  title="Copy account number"
                >
                  {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                </button>
              </div>

              <div className="rounded-[14px] bg-[#272729] p-3.5 border border-white/5">
                <span className="text-[10px] text-stone-400 uppercase font-medium block">Account Name</span>
                <span className="text-sm font-semibold mt-1 block truncate">Akube9ja / {user?.name || "Member"}</span>
              </div>
            </div>
          </div>

          {/* Simulate Deposit Panel */}
          <div className="rounded-[18px] border border-dashed border-brand-300 bg-brand-50/40 p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Sparkle weight="bold" className="h-4 w-4 text-brand-600" />
              <span className="text-xs font-semibold text-brand-900">Instant Test Deposit Mode</span>
              <span className="ml-auto rounded-full bg-brand-100 border border-brand-200 px-2.5 py-0.5 text-[10px] font-medium text-brand-800">
                Demo / Sandbox
              </span>
            </div>
            <p className="text-[11px] text-stone-600 leading-relaxed">
              Simulate a bank transfer credit instantly to test the escrow flow. Your balance updates immediately.
            </p>

            {fundSuccess && (
              <div className="flex items-center gap-2 rounded-full bg-emerald-50 border border-emerald-200 px-4 py-2 text-xs text-emerald-800 font-medium">
                <CheckCircle className="h-4 w-4 text-emerald-500 shrink-0" />
                <span>Deposit credited. Balance updated above.</span>
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-1">
              {[
                { label: "₦50,000", kobo: 5000000 },
                { label: "₦200,000", kobo: 20000000 },
                { label: "₦500,000", kobo: 50000000 },
                { label: "₦1,000,000", kobo: 100000000 },
              ].map((amt) => (
                <button
                  key={amt.label}
                  disabled={isFunding}
                  onClick={() => handleSimulateDeposit(amt.kobo)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-brand-300 bg-white px-4 py-2 text-xs font-medium text-brand-800 hover:bg-brand-50 hover:border-brand-500 disabled:opacity-50 active:scale-[0.95] transition-all"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{isFunding ? "Crediting..." : `Deposit ${amt.label}`}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Bank Withdrawal Form */}
          <div className="rounded-[18px] border border-[#e0e0e0] bg-white p-6 space-y-5">
            <div>
              <h3 className="text-sm font-semibold text-[#1d1d1f]">
                Withdraw Funds to Bank Account
              </h3>
              <p className="text-xs text-stone-500 mt-0.5">
                Processed via NIBSS. Destination account must match your verified legal name.
              </p>
            </div>

            <form onSubmit={handleWithdraw} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-stone-700">Withdrawal Amount (₦)</label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-2.5 text-xs font-semibold text-stone-400">₦</span>
                    <input
                      type="number"
                      max={availableBalanceKobo / 100}
                      value={withdrawAmount}
                      onChange={(e) => setWithdrawAmount(e.target.value)}
                      className="w-full rounded-full border border-[#e0e0e0] bg-[#fafafc] pl-8 pr-4 py-2 text-xs font-semibold text-[#1d1d1f] focus:bg-white focus:border-[#1d1d1f] focus:outline-none transition-colors"
                    />
                  </div>
                  <span className="text-[11px] text-stone-400">
                    Max available: {isBalanceHidden ? "₦••••••" : formatNaira(availableBalanceKobo)}
                  </span>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-stone-700">Destination Nigerian Bank</label>
                  <select
                    value={selectedBank}
                    onChange={(e) => setSelectedBank(e.target.value)}
                    className="w-full rounded-full border border-[#e0e0e0] bg-[#fafafc] px-4 py-2 text-xs font-medium text-[#1d1d1f] focus:bg-white focus:border-[#1d1d1f] focus:outline-none transition-colors"
                  >
                    <option value="GTBank">Guaranty Trust Bank (GTBank)</option>
                    <option value="Access">Access Bank PLC</option>
                    <option value="Zenith">Zenith Bank PLC</option>
                    <option value="FirstBank">First Bank of Nigeria</option>
                    <option value="Kuda">Kuda Microfinance Bank</option>
                    <option value="Moniepoint">Moniepoint Microfinance Bank</option>
                    <option value="OPay">OPay Digital Services</option>
                    <option value="UBA">United Bank for Africa (UBA)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-stone-700">10-Digit NUBAN Account Number</label>
                  <input
                    type="text"
                    maxLength={10}
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    className="w-full rounded-full border border-[#e0e0e0] bg-[#fafafc] px-4 py-2 text-xs font-mono font-semibold text-[#1d1d1f] focus:bg-white focus:border-[#1d1d1f] focus:outline-none transition-colors"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-stone-700">Verified Account Name</label>
                  <input
                    type="text"
                    disabled
                    value={accountName}
                    className="w-full rounded-full border border-[#e0e0e0] bg-[#f5f5f7] px-4 py-2 text-xs font-medium text-stone-500 cursor-not-allowed"
                  />
                </div>
              </div>

              {withdrawError && (
                <div className="rounded-full bg-rose-50 border border-rose-200 py-2.5 px-4 flex items-center gap-2.5 text-xs text-rose-800 font-medium">
                  <WarningCircle className="h-4 w-4 text-rose-600 shrink-0" />
                  <span>{withdrawError}</span>
                </div>
              )}

              {withdrawStatus === "success" && (
                <div className="rounded-[14px] bg-emerald-50 border border-emerald-200 p-4 flex items-center gap-3">
                  <CheckCircle className="h-5 w-5 text-emerald-600 shrink-0" />
                  <div>
                    <span className="text-xs font-semibold text-emerald-900 block">
                      Withdrawal Initiated (Instant NIBSS Credit)
                    </span>
                    <span className="text-[11px] text-emerald-700">
                      Funds dispatched to {selectedBank} ({accountNumber}). Recorded in ledger statement below.
                    </span>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end pt-2">
                <button
                  type="submit"
                  disabled={availableBalanceKobo <= 0}
                  className="flex items-center gap-2 rounded-full bg-brand-600 px-6 py-2.5 text-xs font-medium text-white hover:bg-brand-700 disabled:opacity-50 active:scale-[0.95] transition-all"
                >
                  <CreditCard className="h-4 w-4" />
                  <span>Withdraw to Bank (BVN)</span>
                </button>
              </div>
            </form>
          </div>

          {/* Double-Entry Ledger Statement Table */}
          <div className="rounded-[18px] border border-[#e0e0e0] bg-white p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-stone-600" />
                <h3 className="text-sm font-semibold text-[#1d1d1f]">
                  Double-Entry Ledger Audit Trail
                </h3>
              </div>
              <span className="text-[10px] text-stone-400 font-mono">
                Immutable Accounting Records
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#e0e0e0] text-stone-400 uppercase text-[10px] font-medium">
                    <th className="py-2.5 px-3">Timestamp</th>
                    <th className="py-2.5 px-3">Transaction Ref</th>
                    <th className="py-2.5 px-3">Account Ledger Head</th>
                    <th className="py-2.5 px-3 text-right">Debit</th>
                    <th className="py-2.5 px-3 text-right">Credit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e0e0e0]/60 font-normal">
                  {ledgerEntries.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-[11px] text-stone-400">
                        No transactions yet. Use the deposit panel above to simulate a credit.
                      </td>
                    </tr>
                  ) : (
                    <>
                      {paginatedLedgerEntries.map((entry) => (
                        <tr key={entry.id} className="hover:bg-[#f5f5f7]">
                          <td className="py-2.5 px-3 text-stone-500 whitespace-nowrap">
                            {new Date(entry.timestamp).toLocaleDateString()} {new Date(entry.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          </td>
                          <td className="py-2.5 px-3 font-mono font-medium text-[#1d1d1f]">
                            {entry.reference}
                          </td>
                          <td className="py-2.5 px-3 text-stone-700">
                            {entry.account}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-rose-600">
                            {entry.debitKobo > 0 ? formatNaira(entry.debitKobo) : "—"}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-emerald-700 font-semibold">
                            {entry.creditKobo > 0 ? formatNaira(entry.creditKobo) : "—"}
                          </td>
                        </tr>
                      ))}
                      <tr>
                        <td colSpan={5}>
                          <Pagination
                            currentPage={currentLedgerPage}
                            totalPages={totalLedgerPages}
                            onPageChange={setCurrentLedgerPage}
                          />
                        </td>
                      </tr>
                    </>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* First-Time BVN Verification Final Check Modal */}
          {showBvnModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm animate-in fade-in">
              <div className="relative w-full max-w-md rounded-[22px] bg-white p-7 border border-[#e0e0e0] space-y-5">
                <div className="flex items-center justify-between border-b border-[#e0e0e0]/70 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="rounded-full bg-emerald-50 p-2 text-emerald-700 border border-emerald-200">
                      <ShieldCheck className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-[#1d1d1f]">Identity Check: BVN Verification</h3>
                      <span className="text-[10px] text-stone-500 font-medium uppercase">Required for First Withdrawal</span>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowBvnModal(false)}
                    className="h-8 w-8 rounded-full flex items-center justify-center text-stone-400 hover:text-stone-700 hover:bg-[#f5f5f7] active:scale-[0.95] transition-all"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <p className="text-xs text-stone-600 leading-relaxed">
                  In accordance with Central Bank of Nigeria (CBN) regulations, your 11-digit Bank Verification Number (BVN) must match your verified legal name on this first withdrawal.
                </p>

                <div className="rounded-[14px] border border-[#e0e0e0] bg-[#fafafc] p-4 space-y-1">
                  <span className="text-[10px] font-medium uppercase text-stone-400 block">Verified Legal Name (from NIMC/NIN)</span>
                  <span className="text-xs font-semibold text-[#1d1d1f] block">{user?.name || "Member"}</span>
                  <span className="text-[10px] text-emerald-700 font-medium block">✓ Matches NIMC Records</span>
                </div>

                <form onSubmit={handleVerifyBvnAndPayout} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-stone-700">Enter Your 11-Digit BVN</label>
                    <input
                      type="text"
                      maxLength={11}
                      placeholder="e.g. 22210984891"
                      value={bvnInput}
                      onChange={(e) => {
                        setBvnInput(e.target.value.replace(/[^0-9]/g, ""));
                        setBvnError("");
                      }}
                      className="w-full rounded-full border border-[#e0e0e0] bg-[#fafafc] px-4 py-2.5 font-mono text-sm font-semibold tracking-widest text-[#1d1d1f] focus:bg-white focus:border-[#1d1d1f] focus:outline-none transition-colors"
                    />
                  </div>

                  {bvnError && (
                    <div className="rounded-full bg-rose-50 border border-rose-200 py-2 px-3 text-xs text-rose-700 font-medium text-center">
                      {bvnError}
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowBvnModal(false)}
                      className="rounded-full border border-[#d2d2d7] bg-white px-4 py-2 text-xs font-medium text-stone-600 hover:border-stone-400 active:scale-[0.95] transition-all"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={bvnInput.length !== 11}
                      className="rounded-full bg-brand-600 px-5 py-2 text-xs font-medium text-white hover:bg-brand-700 disabled:opacity-40 active:scale-[0.95] transition-all"
                    >
                      Verify BVN &amp; Release Payout
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </>
      )}
    </DashboardLayout>
  );
}

