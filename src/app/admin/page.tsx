"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Users,
  Package,
  CreditCard,
  Warning,
  BookOpen,
  CheckCircle,
  XCircle,
  TrendUp,
  MagnifyingGlass,
  Lock,
  ArrowRight,
  ShieldWarning,
  ArrowUpRight
} from "@phosphor-icons/react";
import { NairaIcon } from "@/components/ui/NairaIcon";
import { formatNaira } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { AdminCommunicationsCenter } from "@/components/admin/AdminCommunicationsCenter";
import { getLiveLedgerEntries } from "@/lib/supabase/data";

interface AdminStats {
  completedGmvNaira: number;
  activeEscrowNaira: number;
  platformRevenueNaira: number;
  verifiedUsers: number;
}

export default function AdminPage() {
  const { role, switchRole } = useAuth();
  const [activeTab, setActiveTab] = useState<"overview" | "compliance" | "ledger" | "disputes" | "communications">("overview");
  const [adminStats, setAdminStats] = useState<AdminStats>({
    completedGmvNaira: 0,
    activeEscrowNaira: 0,
    platformRevenueNaira: 0,
    verifiedUsers: 0,
  });
  const [transactions, setTransactions] = useState<any[]>([]);
  const [ledgerEntries, setLedgerEntries] = useState<any[]>([]);
  const [disputes, setDisputes] = useState<any[]>([]);
  const [isLoadingTransactions, setIsLoadingTransactions] = useState(true);
  const [isLoadingLedger, setIsLoadingLedger] = useState(true);
  const [isLoadingDisputes, setIsLoadingDisputes] = useState(true);

  useEffect(() => {
    async function loadStats() {
      try {
        const res = await fetch("/api/stats");
        if (res.ok) {
          const data = await res.json();
          const s = data.stats ?? {};
          setAdminStats({
            completedGmvNaira: s.completedGmvNaira ?? 0,
            activeEscrowNaira: s.activeEscrowNaira ?? 0,
            platformRevenueNaira: s.platformRevenueNaira ?? 0,
            verifiedUsers: s.verifiedUsers ?? 0,
          });
        }
      } catch (e) {
        console.error("Failed to load admin stats:", e);
      }
    }

    async function loadTransactions() {
      try {
        const res = await fetch("/api/transactions?role=all");
        if (res.ok) {
          const data = await res.json();
          setTransactions(data.transactions || []);
        }
      } catch (e) {
        console.error("Failed to load transactions:", e);
      } finally {
        setIsLoadingTransactions(false);
      }
    }

    async function loadLedgerEntries() {
      try {
        const entries = await getLiveLedgerEntries("all");
        setLedgerEntries(entries || []);
      } catch (e) {
        console.error("Failed to load ledger entries:", e);
      } finally {
        setIsLoadingLedger(false);
      }
    }

    async function loadDisputes() {
      try {
        const res = await fetch("/api/disputes");
        if (res.ok) {
          const data = await res.json();
          setDisputes(data.disputes || []);
        }
      } catch (e) {
        console.error("Failed to load disputes:", e);
      } finally {
        setIsLoadingDisputes(false);
      }
    }

    loadStats();
    loadTransactions();
    loadLedgerEntries();
    loadDisputes();
  }, []);

  // RLS Security Gate: Administrative Access Only
  if (role !== "admin") {
    return (
      <div className="min-h-[calc(100vh-160px)] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-[18px] border border-stone-200 bg-white p-8 text-center space-y-5">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-100 text-rose-700">
            <ShieldWarning className="h-8 w-8" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-stone-900 tracking-tight">
              Access Restricted (RLS Gate)
            </h2>
            <p className="text-xs text-stone-500 mt-1">
              You are currently browsing as <strong className="font-mono text-stone-800">{role}</strong>. Administrative rights are required to view the Akube9ja Command Center.
            </p>
          </div>

          <div className="pt-2 space-y-2">
            <Link
              href="/admin/login"
              className="w-full inline-block rounded-full bg-[#1d1d1f] py-3 text-xs font-semibold text-white hover:bg-black transition-all active:scale-[0.95]"
            >
              Sign In via Admin Portal
            </Link>
            <Link
              href="/dashboard"
              className="w-full inline-block rounded-full border border-stone-200 py-3 text-xs font-medium text-stone-700 hover:bg-stone-50 transition-all active:scale-[0.95]"
            >
              Return to User Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <DashboardLayout
      title="Platform Command Center"
      subtitle="Identity Compliance, Settlement Ledger &amp; Operational Audit"
      isAdmin={true}
    >
      {/* 4 Metric Cards (Figma 107:2692 Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-[18px] border border-stone-200 bg-white p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-stone-400 uppercase tracking-wider font-bold">
            <span>Total Transacted GMV</span>
            <NairaIcon className="h-4 w-4 text-brand-700" />
          </div>
          <div className="text-2xl font-semibold text-stone-900 tracking-tight">
            {formatNaira(adminStats.completedGmvNaira * 100)}
          </div>
          <div className="text-[11px] text-stone-400">
            Completed trade volume
          </div>
        </div>

        <div className="rounded-[18px] border border-stone-200 bg-white p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-stone-400 uppercase tracking-wider font-bold">
            <span>Active Escrow Funds</span>
            <Lock className="h-4 w-4 text-brand-700" />
          </div>
          <div className="text-2xl font-semibold text-brand-700 tracking-tight">
            {formatNaira(adminStats.activeEscrowNaira * 100)}
          </div>
          <div className="text-[11px] text-stone-400">
            Locked awaiting OTP
          </div>
        </div>

        <div className="rounded-[18px] border border-stone-200 bg-white p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-stone-400 uppercase tracking-wider font-bold">
            <span>10% Platform Revenue</span>
            <CreditCard className="h-4 w-4 text-brand-700" />
          </div>
          <div className="text-2xl font-semibold text-stone-900 tracking-tight">
            {formatNaira(adminStats.platformRevenueNaira * 100)}
          </div>
          <div className="text-[11px] text-stone-400">
            Retained fee earnings
          </div>
        </div>

        <div className="rounded-[18px] border border-stone-200 bg-white p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-stone-400 uppercase tracking-wider font-bold">
            <span>Verified NIN Accounts</span>
            <ShieldCheck className="h-4 w-4 text-brand-700" />
          </div>
          <div className="text-2xl font-semibold text-stone-900 tracking-tight">
            {adminStats.verifiedUsers.toLocaleString()}
          </div>
          <div className="text-[11px] text-stone-400">
            NIN-verified users
          </div>
        </div>
      </div>

      {/* Visual Transaction & Escrow Graph (Figma 107:2635 Graph & transaction graph) */}
      <div className="rounded-[18px] border border-stone-200 bg-white p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-100 pb-4">
          <div>
            <h3 className="text-base font-semibold text-stone-900 tracking-tight">
              Escrow Flow &amp; Trade Velocity
            </h3>
            <p className="text-xs text-stone-500">
              Active concurrent users right now:{" "}
              <strong className="text-brand-700 font-bold">
                {transactions.length} live transactions
              </strong>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1.5 text-xs text-stone-600 font-semibold">
              <span className="h-2 w-2 rounded-full bg-brand-700" /> Completed (₦)
            </span>
            <span className="flex items-center gap-1.5 text-xs text-stone-600 font-semibold">
              <span className="h-2 w-2 rounded-full bg-amber-500" /> Held in Escrow (₦)
            </span>
          </div>
        </div>

        {/* Visual Chart Bars (computed from live transactions) */}
        <div className="flex items-end justify-between h-44 pt-6 px-4">
          {(() => {
            const now = new Date();
            const weeks = [];
            for (let i = 3; i >= 0; i--) {
              const start = new Date(now);
              start.setDate(now.getDate() - i * 7);
              start.setHours(0, 0, 0, 0);
              const end = new Date(start);
              end.setDate(start.getDate() + 6);
              end.setHours(23, 59, 59, 999);
              const weekTx = transactions.filter((tx) => {
                const d = new Date(tx.createdAt);
                return d >= start && d <= end;
              });
              const completed = weekTx.filter((t) => t.status === "COMPLETED").length;
              const inEscrow = weekTx.filter((t) => t.status === "AWAITING_COLLECTION").length;
              const total = weekTx.length || 1;
              weeks.push({
                label: `Wk ${4 - i}`,
                completed: `${Math.round((completed / total) * 100)}%`,
                escrow: `${Math.round((inEscrow / total) * 100)}%`,
                active: i === 0,
              });
            }
            return weeks.map((bar, i) => (
              <div key={i} className="flex flex-col items-center gap-2">
                <div className="flex items-end gap-1.5 h-32">
                  <div
                    className="w-4 sm:w-6 rounded-t bg-brand-700 shadow-sm"
                    style={{ height: bar.completed }}
                  />
                  <div
                    className="w-4 sm:w-6 rounded-t bg-amber-400/80 shadow-sm"
                    style={{ height: bar.escrow }}
                  />
                </div>
                <span className={`text-[11px] font-semibold ${bar.active ? "font-bold text-stone-900" : "text-stone-400"}`}>
                  {bar.label}
                </span>
              </div>
            ));
          })()}
        </div>
      </div>

      {/* Module Tabs (Overview, Compliance, Ledger, Disputes, Communications) */}
      <div className="flex border-b border-stone-200 gap-1 overflow-x-auto">
        {[
          { id: "overview", label: "Live Protected Orders" },
          { id: "compliance", label: "NIN/BVN Verification Queue" },
          { id: "ledger", label: "Double-Entry Ledger" },
          { id: "disputes", label: `Disputes Desk (${disputes.length})` },
          { id: "communications", label: "Communications & Alerts" },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`py-3 px-4 text-xs font-medium border-b-2 transition-all whitespace-nowrap ${activeTab === tab.id
                ? "border-brand-700 text-brand-900"
                : "border-transparent text-stone-500 hover:text-stone-900"
              }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB CONTENT: LIVE ESCROW ORDERS TABLE */}
      {activeTab === "overview" && (
        <div className="rounded-[18px] border border-stone-200 bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50 border-b border-stone-200 text-stone-500 font-medium uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="py-3.5 px-6">Tx ID</th>
                  <th className="py-3.5 px-6">Item (Pre-Loved)</th>
                  <th className="py-3.5 px-6">Buyer &bull; Seller</th>
                  <th className="py-3.5 px-6">Amount</th>
                  <th className="py-3.5 px-6">Status</th>
                  <th className="py-3.5 px-6">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {isLoadingTransactions ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-stone-400 text-xs">
                      Loading transactions…
                    </td>
                  </tr>
                ) : transactions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-stone-400 text-xs">
                      No completed transactions found.
                    </td>
                  </tr>
                ) : (
                  transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-stone-50 transition-colors">
                    <td className="py-4 px-6 font-mono font-bold text-stone-900">
                      {tx.id}
                    </td>
                    <td className="py-4 px-6 font-semibold text-stone-900 max-w-xs truncate">
                      {tx.listingTitle}
                    </td>
                    <td className="py-4 px-6 text-stone-600">
                      {tx.buyerName} &rarr; {tx.sellerName}
                    </td>
                    <td className="py-4 px-6 font-bold text-stone-900">
                      {formatNaira(tx.salePriceKobo)}
                    </td>
                    <td className="py-4 px-6">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium uppercase tracking-wider ${tx.status === "COMPLETED"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-amber-100 text-amber-800"
                        }`}>
                        {tx.status}
                      </span>
                    </td>
                    <td className="py-4 px-6">
                      <Link
                        href="/collection"
                        className="rounded-full bg-stone-900 px-3.5 py-1.5 text-[11px] font-medium text-white hover:bg-brand-700 transition-all active:scale-[0.95]"
                      >
                        Inspect OTP
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB CONTENT: COMPLIANCE */}
      {activeTab === "compliance" && (
        <div className="rounded-[18px] border border-stone-200 bg-white p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-stone-900">
              National Identity Number (NIN) Verification Queue
            </h3>
            <span className="rounded-full bg-brand-50 border border-brand-200 px-3 py-1 text-xs font-bold text-brand-800">
              1 Pending Review
            </span>
          </div>

          <div className="rounded-[14px] border border-stone-200 p-4 bg-stone-50 flex items-center justify-between">
            <div>
              <div className="text-xs font-bold text-stone-900">
                Babatunde Adeyemi (Lagos State)
              </div>
              <div className="text-[11px] text-stone-500">
                NIN: *******5821 &bull; Verification Match Score: 88% &bull; Name consistency checked
              </div>
            </div>
            <div className="flex gap-2">
              <button className="rounded-full bg-brand-700 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-brand-800 transition-all active:scale-[0.95]">
                Approve NIN
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT: LEDGER */}
      {activeTab === "ledger" && (
        <div className="rounded-[18px] border border-stone-200 bg-white p-6 space-y-4">
          <h3 className="text-sm font-semibold text-stone-900">
            Immutable Double-Entry Ledger (Integer Kobo Precision)
          </h3>
          <div className="overflow-x-auto border border-stone-200 rounded-[14px]">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-stone-50 border-b border-stone-200 font-sans text-stone-500 font-medium uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="py-3 px-4">Ledger ID</th>
                  <th className="py-3 px-4">Tx Ref</th>
                  <th className="py-3 px-4">Account Head</th>
                  <th className="py-3 px-4">Debit</th>
                  <th className="py-3 px-4">Credit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {isLoadingLedger ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-stone-400 text-xs">
                      Loading ledger entries…
                    </td>
                  </tr>
                ) : ledgerEntries.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-stone-400 text-xs">
                      No ledger entries found.
                    </td>
                  </tr>
                ) : (
                  ledgerEntries.map((entry) => (
                  <tr key={entry.id}>
                    <td className="py-3 px-4 text-stone-400">{entry.id}</td>
                    <td className="py-3 px-4 font-bold text-stone-800">{entry.transactionId}</td>
                    <td className="py-3 px-4 font-sans font-medium text-stone-900">{entry.account}</td>
                    <td className="py-3 px-4 font-bold text-stone-900">
                      {entry.debitKobo > 0 ? formatNaira(entry.debitKobo) : "-"}
                    </td>
                    <td className="py-3 px-4 font-bold text-brand-700">
                      {entry.creditKobo > 0 ? formatNaira(entry.creditKobo) : "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB CONTENT: DISPUTES */}
      {activeTab === "disputes" && (
        <div className="rounded-[18px] border border-stone-200 bg-white p-6 space-y-4">
          {isLoadingDisputes ? (
            <div className="py-8 text-center text-stone-400 text-xs">Loading disputes…</div>
          ) : disputes.length === 0 ? (
            <div className="py-8 text-center text-stone-400 text-xs">No disputes found.</div>
          ) : (
            disputes.map((disp) => (
            <div key={disp.id} className="rounded-[14px] border border-amber-200 bg-amber-50/40 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono font-bold text-xs text-stone-900">{disp.id}</span>
                <span className="rounded-full bg-amber-200 px-2.5 py-0.5 text-[10px] font-medium text-amber-900 uppercase">
                  {disp.status}
                </span>
              </div>
              <div className="text-xs font-bold text-stone-900">
                Item: {disp.listingTitle} ({formatNaira(disp.amountKobo)})
              </div>
              <p className="text-xs text-stone-600">
                Claim: &quot;{disp.reason}&quot;
              </p>
              <div className="flex gap-2 pt-2">
                <button className="rounded-full bg-brand-700 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-brand-800 transition-all active:scale-[0.95]">
                  Authorize Escrow Refund to Buyer
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB CONTENT: COMMUNICATIONS & NOTIFICATIONS DISPATCH */}
      {activeTab === "communications" && <AdminCommunicationsCenter />}
    </DashboardLayout>
  );
}

