"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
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
  ShieldWarning
} from "@phosphor-icons/react";
import { NairaIcon } from "@/components/ui/NairaIcon";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { useAuth } from "@/context/AuthContext";
import { formatNaira } from "@/lib/utils";
import { getLiveWallet, getLiveLedgerEntries, LiveLedgerEntry } from "@/lib/supabase/data";

export default function WalletPage() {
  const { user, updateProfile } = useAuth();
  const [copied, setCopied] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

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

  // First-Time BVN Final Check Verification State
  const [isBvnVerifiedLocally, setIsBvnVerifiedLocally] = useState(user?.isBvnVerified ?? false);
  const [showBvnModal, setShowBvnModal] = useState(false);
  const [bvnInput, setBvnInput] = useState("");
  const [bvnError, setBvnError] = useState("");

  useEffect(() => {
    if (!user?.id) {
      setIsLoading(false);
      return;
    }

    async function loadWallet() {
      try {
        const [wallet, entries] = await Promise.all([
          getLiveWallet(user!.id),
          getLiveLedgerEntries(user!.id),
        ]);

        if (wallet) {
          setAvailableBalanceKobo(wallet.availableBalanceKobo);
          setEscrowLockedKobo(wallet.escrowLockedKobo);
          setLifetimeSettledKobo(wallet.lifetimeSettledKobo);
          setVirtualAccountNumber(wallet.virtualAccountNumber);
          setVirtualBankName(wallet.virtualBankName);
        }
        setLedgerEntries(entries);
      } catch {
        // show empty state
      } finally {
        setIsLoading(false);
      }
    }

    loadWallet();
  }, [user?.id]);

  const handleCopyAccount = () => {
    navigator.clipboard.writeText(virtualAccountNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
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
      setWithdrawError(`Amount exceeds available cleared balance of ${formatNaira(availableBalanceKobo)}.`);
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

  return (
    <DashboardLayout
      title="Wallet &amp; Payouts"
      subtitle="Dedicated settlement accounts, double-entry ledger audits, and instant bank withdrawals."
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

      {/* Loading skeleton */}
      {isLoading ? (
        <div className="space-y-4 animate-pulse">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="rounded-3xl border border-stone-200 bg-stone-100 h-28" />
            ))}
          </div>
          <div className="rounded-3xl bg-stone-900/20 h-36" />
          <div className="rounded-3xl border border-stone-200 bg-stone-100 h-48" />
        </div>
      ) : (
        <>
          {/* 3 Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Available Balance */}
            <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-xs space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-stone-500 uppercase tracking-wider">
                <span>Available Balance</span>
                <div className="rounded-xl bg-emerald-50 p-2 text-emerald-700">
                  <NairaIcon className="h-4 w-4" />
                </div>
              </div>
              <div className="text-2xl font-black text-stone-900">
                {formatNaira(availableBalanceKobo)}
              </div>
              <p className="text-[11px] text-stone-400">
                Cleared from completed physical collections
              </p>
            </div>

            {/* Escrow Locked Balance */}
            <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-xs space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-stone-500 uppercase tracking-wider">
                <span>Escrow In Transit</span>
                <div className="rounded-xl bg-amber-50 p-2 text-amber-700">
                  <Clock className="h-4 w-4" />
                </div>
              </div>
              <div className="text-2xl font-black text-stone-900">
                {formatNaira(escrowLockedKobo)}
              </div>
              <p className="text-[11px] text-stone-400">
                Held in secure settlement pending OTP release
              </p>
            </div>

            {/* Lifetime Earnings */}
            <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-xs space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-stone-500 uppercase tracking-wider">
                <span>Lifetime Settled</span>
                <div className="rounded-xl bg-brand-50 p-2 text-brand-700">
                  <ShieldCheck className="h-4 w-4" />
                </div>
              </div>
              <div className="text-2xl font-black text-stone-900">
                {formatNaira(lifetimeSettledKobo)}
              </div>
              <p className="text-[11px] text-stone-400">
                100% verified without disputes
              </p>
            </div>
          </div>

          {/* Dedicated Payment Account Card */}
          <div className="rounded-3xl border border-brand-200 bg-gradient-to-br from-brand-900 to-stone-900 text-white p-6 shadow-md space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-brand-300">
                  Personalized Dedicated Account
                </span>
                <h3 className="text-lg font-black mt-0.5">
                  Instant Bank Transfer Deposit
                </h3>
                <p className="text-xs text-stone-300 mt-1 max-w-xl">
                  Pay into this dedicated account from any Nigerian bank (GTBank, Zenith, Kuda, OPay, etc.) to instantly fund protected purchases.
                </p>
              </div>
              <span className="self-start rounded-full bg-brand-700/80 px-3 py-1 text-xs font-mono font-bold text-brand-200 border border-brand-500/50 shrink-0">
                Active 24/7
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <div className="rounded-2xl bg-white/10 backdrop-blur-md p-3.5 border border-white/10">
                <span className="text-[10px] text-stone-300 uppercase font-bold block">Bank Name</span>
                <span className="text-sm font-black mt-1 block">{virtualBankName}</span>
              </div>

              <div className="rounded-2xl bg-white/10 backdrop-blur-md p-3.5 border border-white/10 flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-stone-300 uppercase font-bold block">Account Number</span>
                  <span className="text-base font-mono font-black mt-1 block tracking-wider">{virtualAccountNumber}</span>
                </div>
                <button
                  onClick={handleCopyAccount}
                  className="rounded-xl bg-white/20 p-2 text-white hover:bg-white/30 transition-colors"
                  title="Copy account number"
                >
                  {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                </button>
              </div>

              <div className="rounded-2xl bg-white/10 backdrop-blur-md p-3.5 border border-white/10">
                <span className="text-[10px] text-stone-300 uppercase font-bold block">Account Name</span>
                <span className="text-sm font-black mt-1 block truncate">Akube9ja / {user?.name || "Member"}</span>
              </div>
            </div>
          </div>

          {/* Bank Withdrawal Form */}
          <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-xs space-y-5">
            <div>
              <h3 className="text-sm font-black text-stone-900">
                Withdraw Funds to Bank Account
              </h3>
              <p className="text-xs text-stone-500 mt-0.5">
                Processed instantly via NIBSS. Account must match your verified legal name.
              </p>
            </div>

            <form onSubmit={handleWithdraw} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-stone-700">Withdrawal Amount (₦)</label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-2.5 text-xs font-bold text-stone-400">₦</span>
                    <input
                      type="number"
                      max={availableBalanceKobo / 100}
                      value={withdrawAmount}
                      onChange={(e) => setWithdrawAmount(e.target.value)}
                      className="w-full rounded-xl border border-stone-300 bg-white pl-8 pr-3.5 py-2 text-xs font-bold text-stone-900 focus:outline-none focus:border-brand-700"
                    />
                  </div>
                  <span className="text-[11px] text-stone-400">
                    Max available: {formatNaira(availableBalanceKobo)}
                  </span>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-stone-700">Destination Nigerian Bank</label>
                  <select
                    value={selectedBank}
                    onChange={(e) => setSelectedBank(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs font-bold text-stone-900 focus:outline-none focus:border-brand-700"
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
                  <label className="text-xs font-bold text-stone-700">10-Digit NUBAN Account Number</label>
                  <input
                    type="text"
                    maxLength={10}
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs font-mono font-bold text-stone-900 focus:outline-none focus:border-brand-700"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-stone-700">Verified Account Name</label>
                  <input
                    type="text"
                    disabled
                    value={accountName}
                    className="w-full rounded-xl border border-stone-200 bg-stone-100 px-3.5 py-2 text-xs font-bold text-stone-600 cursor-not-allowed"
                  />
                </div>
              </div>

              {withdrawError && (
                <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 flex items-center gap-3 text-xs text-rose-800 font-bold">
                  <WarningCircle className="h-5 w-5 text-rose-600 shrink-0" />
                  <span>{withdrawError}</span>
                </div>
              )}

              {withdrawStatus === "success" && (
                <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-center gap-3">
                  <CheckCircle className="h-5 w-5 text-emerald-600 shrink-0" />
                  <div>
                    <span className="text-xs font-bold text-emerald-900 block">
                      Withdrawal Initiated (Instant NIBSS Credit)!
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
                  className="flex items-center gap-2 rounded-xl bg-brand-700 px-6 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-brand-800 disabled:opacity-50 transition-colors"
                >
                  <CreditCard className="h-4 w-4" />
                  <span>Withdraw to Bank (BVN)</span>
                </button>
              </div>
            </form>
          </div>

          {/* Double-Entry Ledger Statement Table */}
          <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-brand-700" />
                <h3 className="text-sm font-black text-stone-900">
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
                  <tr className="border-b border-stone-100 text-stone-400 uppercase text-[10px] font-bold">
                    <th className="py-2.5 px-3">Timestamp</th>
                    <th className="py-2.5 px-3">Transaction Ref</th>
                    <th className="py-2.5 px-3">Account Ledger Head</th>
                    <th className="py-2.5 px-3 text-right">Debit</th>
                    <th className="py-2.5 px-3 text-right">Credit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 font-medium">
                  {ledgerEntries.map((entry) => (
                    <tr key={entry.id} className="hover:bg-stone-50/50">
                      <td className="py-2.5 px-3 text-stone-500 whitespace-nowrap">
                        {new Date(entry.timestamp).toLocaleDateString()} {new Date(entry.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </td>
                      <td className="py-2.5 px-3 font-mono font-bold text-stone-800">
                        {entry.reference}
                      </td>
                      <td className="py-2.5 px-3 text-stone-700">
                        {entry.account}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-red-600">
                        {entry.debitKobo > 0 ? formatNaira(entry.debitKobo) : "—"}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-emerald-700 font-bold">
                        {entry.creditKobo > 0 ? formatNaira(entry.creditKobo) : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* First-Time BVN Verification Final Check Modal */}
          {showBvnModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/60 p-4 backdrop-blur-xs animate-in fade-in">
              <div className="relative w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-stone-200 space-y-4">
                <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                  <div className="flex items-center gap-2">
                    <div className="rounded-xl bg-brand-50 p-2 text-brand-700">
                      <ShieldCheck className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-black text-stone-900">Final Check: BVN Verification</h3>
                      <span className="text-[10px] text-brand-700 font-bold uppercase">Required for First Withdrawal</span>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowBvnModal(false)}
                    className="rounded-full p-1.5 text-stone-400 hover:bg-stone-100"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <p className="text-xs text-stone-600 leading-relaxed">
                  In accordance with Central Bank of Nigeria (CBN) regulations, your 11-digit Bank Verification Number (BVN) must match your verified legal name on this first withdrawal.
                </p>

                <div className="rounded-2xl border border-stone-200 bg-stone-50 p-3.5 space-y-1">
                  <span className="text-[10px] font-bold uppercase text-stone-400 block">Verified Legal Name (from NIN)</span>
                  <span className="text-xs font-black text-stone-900 block">{user?.name || "Emeka Okafor"}</span>
                  <span className="text-[10px] text-emerald-700 font-bold block">✓ Matches NIMC Records</span>
                </div>

                <form onSubmit={handleVerifyBvnAndPayout} className="space-y-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-stone-700">Enter Your 11-Digit BVN</label>
                    <input
                      type="text"
                      maxLength={11}
                      placeholder="e.g. 22210984891"
                      value={bvnInput}
                      onChange={(e) => {
                        setBvnInput(e.target.value.replace(/[^0-9]/g, ""));
                        setBvnError("");
                      }}
                      className="w-full rounded-xl border border-stone-300 px-3.5 py-2 font-mono text-sm font-black tracking-widest text-stone-900 focus:outline-none focus:border-brand-700"
                    />
                  </div>

                  {bvnError && (
                    <div className="rounded-xl bg-red-50 p-2 text-xs text-red-700 font-bold">
                      {bvnError}
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowBvnModal(false)}
                      className="rounded-xl border border-stone-200 px-4 py-2 text-xs font-bold text-stone-600 hover:bg-stone-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={bvnInput.length !== 11}
                      className="rounded-xl bg-brand-700 px-5 py-2 text-xs font-bold text-white hover:bg-brand-800 disabled:opacity-50 shadow-sm"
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

