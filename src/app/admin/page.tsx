"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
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
  ArrowUpRight,
  List,
  Table,
  Building,
  Clock
} from "@phosphor-icons/react";
import { NairaIcon } from "@/components/ui/NairaIcon";
import { Pagination } from "@/components/ui/Pagination";
import { formatNaira } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { AdminCommunicationsCenter } from "@/components/admin/AdminCommunicationsCenter";
import { getAdminLedgerEntries } from "@/lib/supabase/data";

const PAGE_SIZE = 10;

interface AdminStats {
  completedGmvNaira: number;
  activeEscrowNaira: number;
  platformRevenueNaira: number;
  verifiedUsers: number;
  totalUsers: number;
  totalActiveListings: number;
}

interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: string;
  phone: string;
  isNinVerified: boolean;
  isBvnVerified: boolean;
  avatar: string | null;
  availableBalanceKobo: number;
  escrowLockedKobo: number;
  lifetimeSettledKobo: number;
  createdAt: string;
}

interface AdminListing {
  id: string;
  title: string;
  priceKobo: number;
  category: string;
  condition: string;
  state: string;
  status: string;
  images: string[];
  views: number;
  saves: number;
  createdAt: string;
  seller: any;
}

interface KycQueueItem {
  id: string;
  email: string;
  name: string;
  role: string;
  phone: string;
  ninVerified: boolean;
  bvnVerified: boolean;
  ninStatus: string;
  bvnStatus: string;
  overallStatus: string;
  avatar: string | null;
  createdAt: string;
  updatedAt: string;
}

const ADMIN_TABS = ["overview", "compliance", "ledger", "disputes", "communications", "users", "listings", "analytics"] as const;

export default function AdminPage() {
  return (
    <Suspense>
      <AdminContent />
    </Suspense>
  );
}

function AdminContent() {
  const { role } = useAuth();
  const tabParam = useSearchParams().get("tab");
  const [loadErrors, setLoadErrors] = useState<string[]>([]);
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<(typeof ADMIN_TABS)[number]>("overview");

  useEffect(() => {
    setActiveTab(ADMIN_TABS.find((t) => t === tabParam) || "overview");
  }, [tabParam]);

  const [timeRange, setTimeRange] = useState<"7d" | "30d" | "90d">("30d");
  const [adminStats, setAdminStats] = useState<AdminStats>({
    completedGmvNaira: 0,
    activeEscrowNaira: 0,
    platformRevenueNaira: 0,
    verifiedUsers: 0,
    totalUsers: 0,
    totalActiveListings: 0,
  });
  const [transactions, setTransactions] = useState<any[]>([]);
  const [ledgerEntries, setLedgerEntries] = useState<any[]>([]);
  const [currentLedgerPage, setCurrentLedgerPage] = useState(1);
  const [disputes, setDisputes] = useState<any[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [listings, setListings] = useState<AdminListing[]>([]);
  const [kycQueue, setKycQueue] = useState<KycQueueItem[]>([]);
  // Analytics state
  const [revenueAnalytics, setRevenueAnalytics] = useState<any>(null);
  const [usersAnalytics, setUsersAnalytics] = useState<any>(null);
  const [marketplaceAnalytics, setMarketplaceAnalytics] = useState<any>(null);
  const [operationsAnalytics, setOperationsAnalytics] = useState<any>(null);
  const [complianceAnalytics, setComplianceAnalytics] = useState<any>(null);
  const [isLoadingAnalytics, setIsLoadingAnalytics] = useState(false);
  const [isLoadingTransactions, setIsLoadingTransactions] = useState(true);
  const [isLoadingLedger, setIsLoadingLedger] = useState(true);
  const [isLoadingDisputes, setIsLoadingDisputes] = useState(true);
  const [isLoadingUsers, setIsLoadingUsers] = useState(true);
  const [isLoadingListings, setIsLoadingListings] = useState(true);
  const [isLoadingKyc, setIsLoadingKyc] = useState(true);

  const resolveDispute = async (id: string, status: "resolved_buyer" | "resolved_seller") => {
    setResolvingId(id);
    try {
      const res = await fetch("/api/disputes", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Could not save the decision.");
      setDisputes((prev) => prev.map((d) => (d.id === id ? { ...d, status } : d)));
    } catch (e: any) {
      setLoadErrors([e?.message || "Could not save the decision."]);
    } finally {
      setResolvingId(null);
    }
  };

  useEffect(() => {
    if (role !== "admin") return;
    setLoadErrors([]);
    const reportFailure = (what: string) =>
      setLoadErrors((prev) => (prev.includes(what) ? prev : [...prev, what]));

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
            totalUsers: s.totalUsers ?? 0,
            totalActiveListings: s.totalActiveListings ?? 0,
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
        } else reportFailure("Orders could not be loaded.");
      } catch (e) {
        console.error("Failed to load transactions:", e);
      } finally {
        setIsLoadingTransactions(false);
      }
    }

    async function loadLedgerEntries() {
      try {
        const entries = await getAdminLedgerEntries();
        setLedgerEntries(entries || []);
      } catch (e) {
        console.error("Failed to load ledger entries:", e);
        reportFailure("The ledger could not be loaded.");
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
        } else reportFailure("Disputes could not be loaded.");
      } catch (e) {
        console.error("Failed to load disputes:", e);
      } finally {
        setIsLoadingDisputes(false);
      }
    }

    async function loadUsers() {
      try {
        const res = await fetch("/api/admin/users?role=all&limit=100");
        if (res.ok) {
          const data = await res.json();
          setUsers(data.users || []);
        } else reportFailure("Users could not be loaded.");
      } catch (e) {
        console.error("Failed to load users:", e);
      } finally {
        setIsLoadingUsers(false);
      }
    }

    async function loadListings() {
      try {
        const res = await fetch("/api/admin/listings?status=all&limit=100");
        if (res.ok) {
          const data = await res.json();
          setListings(data.listings || []);
        } else reportFailure("Listings could not be loaded.");
      } catch (e) {
        console.error("Failed to load listings:", e);
      } finally {
        setIsLoadingListings(false);
      }
    }

    async function loadKycQueue() {
      try {
        const res = await fetch("/api/admin/kyc-queue?status=pending&limit=100");
        if (res.ok) {
          const data = await res.json();
          setKycQueue(data.kycQueue || []);
        } else reportFailure("The verification queue could not be loaded.");
      } catch (e) {
        console.error("Failed to load KYC queue:", e);
      } finally {
        setIsLoadingKyc(false);
      }
    }

    async function fetchAnalytics() {
      setIsLoadingAnalytics(true);
      try {
        const [rev, users, mkt, ops, comp] = await Promise.all([
          fetch(`/api/admin/analytics/revenue?range=${timeRange}`),
          fetch(`/api/admin/analytics/users?range=${timeRange}`),
          fetch(`/api/admin/analytics/marketplace?range=${timeRange}`),
          fetch(`/api/admin/analytics/operations?range=${timeRange}`),
          fetch(`/api/admin/analytics/compliance?range=${timeRange}`),
        ]);
        if (rev.ok) setRevenueAnalytics(await rev.json());
        if (users.ok) setUsersAnalytics(await users.json());
        if (mkt.ok) setMarketplaceAnalytics(await mkt.json());
        if (ops.ok) setOperationsAnalytics(await ops.json());
        if (comp.ok) setComplianceAnalytics(await comp.json());
      } catch (e) {
        console.error("Failed to load analytics:", e);
      } finally {
        setIsLoadingAnalytics(false);
      }
    }

    loadStats();
    loadTransactions();
    loadLedgerEntries();
    loadDisputes();
    loadUsers();
    loadListings();
    loadKycQueue();
    fetchAnalytics();
  }, [timeRange, role]);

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

  const totalLedgerPages = Math.ceil(ledgerEntries.length / PAGE_SIZE) || 1;
  const paginatedLedgerEntries = ledgerEntries.slice((currentLedgerPage - 1) * PAGE_SIZE, currentLedgerPage * PAGE_SIZE);

  return (
    <DashboardLayout
      title="Platform Command Center"
      subtitle="Identity Compliance, Settlement Ledger &amp; Operational Audit"
      isAdmin={true}
    >
      {loadErrors.length > 0 && (
        <div role="alert" className="rounded-[14px] border border-rose-200 bg-rose-50 p-4 text-xs font-medium text-rose-700">
          {loadErrors.join(" ")}
        </div>
      )}

      {/* 6 Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="rounded-[18px] border border-stone-200 bg-white p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-stone-400 uppercase tracking-wider font-bold">
            <span>Total Registered Users</span>
            <Users className="h-4 w-4 text-brand-700" />
          </div>
          <div className="text-2xl font-semibold text-stone-900 tracking-tight">
            {adminStats.totalUsers.toLocaleString()}
          </div>
          <div className="text-[11px] text-stone-400">
            All platform accounts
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

        <div className="rounded-[18px] border border-stone-200 bg-white p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-stone-400 uppercase tracking-wider font-bold">
            <span>Total Products Posted</span>
            <Package className="h-4 w-4 text-brand-700" />
          </div>
          <div className="text-2xl font-semibold text-stone-900 tracking-tight">
            {adminStats.totalActiveListings.toLocaleString()}
          </div>
          <div className="text-[11px] text-stone-400">
            Active listings
          </div>
        </div>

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
      </div>

      {/* Visual Transaction & Escrow Graph */}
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

      {/* Module Tabs */}
      <div className="flex border-b border-stone-200 gap-1 overflow-x-auto">
        {[
          { id: "overview", label: "Live Protected Orders" },
          { id: "compliance", label: `NIN/BVN Verification Queue (${kycQueue.length})` },
          { id: "ledger", label: "Double-Entry Ledger" },
          { id: "disputes", label: `Disputes Desk (${disputes.length})` },
          { id: "users", label: `Users (${users.length})` },
          { id: "listings", label: `Listings (${listings.length})` },
          { id: "communications", label: "Communications & Alerts" },
          { id: "analytics", label: "Analytics & Trends" },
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
                ) : transactions.map((tx) => (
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

      {/* TAB CONTENT: KYC COMPLIANCE QUEUE */}
      {activeTab === "compliance" && (
        <div className="rounded-[18px] border border-stone-200 bg-white p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-stone-900">
                National Identity Number (NIN) Verification Queue
              </h3>
              <p className="text-xs text-stone-500 mt-1">
                Users awaiting identity verification
              </p>
            </div>
            <div className="flex gap-2">
              <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-medium ${kycQueue.filter((u) => u.ninStatus === "pending").length > 0 ? "bg-amber-100 text-amber-900" : "bg-emerald-100 text-emerald-900"}`}>
                {kycQueue.filter((u) => u.ninStatus === "pending").length} Pending NIN
              </span>
              <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-medium ${kycQueue.filter((u) => u.bvnStatus === "pending").length > 0 ? "bg-amber-100 text-amber-900" : "bg-emerald-100 text-emerald-900"}`}>
                {kycQueue.filter((u) => u.bvnStatus === "pending").length} Pending BVN
              </span>
            </div>
          </div>

          {isLoadingKyc ? (
            <div className="py-8 text-center text-stone-400 text-xs">Loading KYC queue…</div>
          ) : kycQueue.length === 0 ? (
            <div className="py-8 text-center text-stone-400 text-xs">
              No KYC verification requests pending.
            </div>
          ) : (
            <div className="overflow-x-auto border border-stone-200 rounded-[14px]">
              <table className="w-full text-left text-xs">
                <thead className="bg-stone-50 border-b border-stone-200 text-stone-500 font-medium uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="py-3 px-4">User</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">NIN</th>
                    <th className="py-3 px-4">BVN</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {kycQueue.map((item) => (
                    <tr key={item.id} className="hover:bg-stone-50 transition-colors">
                      <td className="py-3 px-4 flex items-center gap-2">
                        <img src={item.avatar || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100"} alt={item.name} className="h-8 w-8 rounded-full object-cover" />
                        <span className="text-xs font-medium text-stone-900">{item.name}</span>
                      </td>
                      <td className="py-3 px-4 text-xs text-stone-600 truncate max-w-xs">{item.email}</td>
                      <td className="py-3 px-4 text-xs font-medium text-stone-900">{item.role}</td>
                      <td className="py-3 px-4 text-xs font-mono text-stone-600">{item.ninStatus}</td>
                      <td className="py-3 px-4 text-xs font-mono text-stone-600">{item.bvnStatus}</td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium uppercase ${item.overallStatus === "approved" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                          {item.overallStatus}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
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
                  <>
                    {paginatedLedgerEntries.map((entry) => (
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
                    <tr>
                      <td colSpan={6}>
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
      )}

      {/* TAB CONTENT: DISPUTES */}
      {activeTab === "disputes" && (
        <div className="rounded-[18px] border border-stone-200 bg-white p-6 space-y-4">
          {isLoadingDisputes ? (
            <div className="py-8 text-center text-stone-400 text-xs">Loading disputes…</div>
          ) : disputes.length === 0 ? (
            <div className="py-8 text-center text-stone-400 text-xs">No disputes found.</div>
          ) : disputes.map((disp) => (
            <div key={disp.id} className="rounded-[14px] border border-amber-200 bg-amber-50/40 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono font-bold text-xs text-stone-900">{disp.id}</span>
                <span className="rounded-full bg-amber-200 px-2.5 py-0.5 text-[10px] font-medium text-amber-900 uppercase">
                  {disp.status.replace(/_/g, " ")}
                </span>
              </div>
              <div className="text-xs font-bold text-stone-900">
                Item: {disp.listingTitle} ({formatNaira(disp.amountKobo)})
              </div>
              <p className="text-xs text-stone-600">
                Claim: &quot;{disp.reason}&quot;
              </p>
              {disp.status === "under_review" && (
                <div className="space-y-2 pt-2">
                  <div className="flex gap-2">
                    {(["resolved_buyer", "resolved_seller"] as const).map((decision) => (
                      <button
                        key={decision}
                        disabled={resolvingId === disp.id}
                        onClick={() => resolveDispute(disp.id, decision)}
                        className="rounded-full bg-brand-700 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-brand-800 disabled:opacity-40 transition-all active:scale-[0.95]"
                      >
                        {decision === "resolved_buyer" ? "Decide for Buyer" : "Decide for Seller"}
                      </button>
                    ))}
                  </div>
                  <p className="text-[11px] text-stone-500">Records the decision and notifies both people. It does not move escrow funds.</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* TAB CONTENT: USERS DIRECTORY */}
      {activeTab === "users" && (
        <div className="rounded-[18px] border border-stone-200 bg-white p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-stone-900">
              Platform Users Directory
            </h3>
            <div className="flex gap-2">
              <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-medium bg-emerald-100 text-emerald-900`}>
                {users.filter((u) => u.role === "buyer" || u.role === "user").length} Buyers
              </span>
              <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-medium bg-brand-100 text-brand-900`}>
                {users.filter((u) => u.role === "seller" || u.role === "verified_seller").length} Sellers
              </span>
            </div>
          </div>

          {isLoadingUsers ? (
            <div className="py-8 text-center text-stone-400 text-xs">Loading users…</div>
          ) : users.length === 0 ? (
            <div className="py-8 text-center text-stone-400 text-xs">
              No users found.
            </div>
          ) : (
            <div className="overflow-x-auto border border-stone-200 rounded-[14px]">
              <table className="w-full text-left text-xs">
                <thead className="bg-stone-50 border-b border-stone-200 text-stone-500 font-medium uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="py-3 px-4">User</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">NIN</th>
                    <th className="py-3 px-4">BVN</th>
                    <th className="py-3 px-4 text-right">Balance</th>
                    <th className="py-3 px-4 text-right">Escrow</th>
                    <th className="py-3 px-4 text-right">Settled</th>
                    <th className="py-3 px-4">Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {users.map((user) => (
                    <tr key={user.id} className="hover:bg-stone-50 transition-colors">
                      <td className="py-3 px-4 flex items-center gap-2">
                        <img src={user.avatar || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100"} alt={user.name} className="h-8 w-8 rounded-full object-cover" />
                        <span className="text-xs font-medium text-stone-900">{user.name}</span>
                      </td>
                      <td className="py-3 px-4 text-xs text-stone-600 truncate max-w-xs">{user.email}</td>
                      <td className="py-3 px-4 text-xs font-medium text-stone-900 capitalize">{user.role}</td>
                      <td className="py-3 px-4 text-xs font-mono text-stone-600">{user.isNinVerified ? "✓" : "✗"}</td>
                      <td className="py-3 px-4 text-xs font-mono text-stone-600">{user.isBvnVerified ? "✓" : "✗"}</td>
                      <td className="py-3 px-4 text-right text-xs font-mono text-stone-600">{formatNaira(user.availableBalanceKobo)}</td>
                      <td className="py-3 px-4 text-right text-xs font-mono text-amber-600">{formatNaira(user.escrowLockedKobo)}</td>
                      <td className="py-3 px-4 text-right text-xs font-mono text-brand-600">{formatNaira(user.lifetimeSettledKobo)}</td>
                      <td className="py-3 px-4 text-xs text-stone-500">{new Date(user.createdAt).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB CONTENT: LISTINGS DIRECTORY */}
      {activeTab === "listings" && (
        <div className="rounded-[18px] border border-stone-200 bg-white p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-stone-900">
              All Marketplace Listings
            </h3>
            <div className="flex gap-2">
              <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-medium bg-emerald-100 text-emerald-900`}>
                {listings.filter((l) => l.status === "active").length} Active
              </span>
              <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-medium bg-amber-100 text-amber-900`}>
                {listings.filter((l) => l.status === "sold" || l.status === "reserved").length} Sold
              </span>
            </div>
          </div>

          {isLoadingListings ? (
            <div className="py-8 text-center text-stone-400 text-xs">Loading listings…</div>
          ) : listings.length === 0 ? (
            <div className="py-8 text-center text-stone-400 text-xs">
              No listings found.
            </div>
          ) : (
            <div className="overflow-x-auto border border-stone-200 rounded-[14px]">
              <table className="w-full text-left text-xs">
                <thead className="bg-stone-50 border-b border-stone-200 text-stone-500 font-medium uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="py-3 px-4">Listing</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Price</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Seller</th>
                    <th className="py-3 px-4 text-right">Views</th>
                    <th className="py-3 px-4 text-right">Saves</th>
                    <th className="py-3 px-4">Posted</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {listings.map((listing) => (
                    <tr key={listing.id} className="hover:bg-stone-50 transition-colors">
                      <td className="py-3 px-4 flex items-center gap-2">
                        {listing.images?.[0] ? (
                          <img src={listing.images[0]} alt={listing.title} className="h-8 w-8 rounded object-cover" />
                        ) : (
                          <div className="h-8 w-8 rounded bg-stone-100 flex items-center justify-center">
                            <Package className="h-4 w-4 text-stone-400" />
                          </div>
                        )}
                        <span className="text-xs font-medium text-stone-900 truncate max-w-xs">{listing.title}</span>
                      </td>
                      <td className="py-3 px-4 text-xs text-stone-600 capitalize">{listing.category}</td>
                      <td className="py-3 px-4 text-xs font-mono text-stone-900">{formatNaira(listing.priceKobo)}</td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium uppercase ${listing.status === "active" ? "bg-emerald-100 text-emerald-800" : listing.status === "sold" || listing.status === "reserved" ? "bg-amber-100 text-amber-800" : "bg-stone-100 text-stone-700"}`}>
                          {listing.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs text-stone-600 truncate max-w-sm">{listing.seller?.full_name || "Unknown"}</td>
                      <td className="py-3 px-4 text-right text-xs text-stone-500">{listing.views}</td>
                      <td className="py-3 px-4 text-right text-xs text-stone-500">{listing.saves}</td>
                      <td className="py-3 px-4 text-xs text-stone-500">{new Date(listing.createdAt).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB CONTENT: COMMUNICATIONS & NOTIFICATIONS DISPATCH */}
      {activeTab === "communications" && <AdminCommunicationsCenter />}

      {/* TAB CONTENT: ANALYTICS & TRENDS */}
      {activeTab === "analytics" && (
        <div className="rounded-[18px] border border-stone-200 bg-white p-6 space-y-6">
          {/* Time range selector */}
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-stone-900">
                Platform Analytics
              </h3>
              <p className="text-xs text-stone-500 mt-1">
                Trends and operational metrics across the marketplace
              </p>
            </div>
            <div className="inline-flex items-center rounded-lg border border-stone-200 bg-white p-1">
              {(["7d", "30d", "90d"] as const).map((label) => (
                <button
                  key={label}
                  onClick={() => setTimeRange(label)}
                  className={`px-3 py-1.5 text-xs font-medium transition-colors ${
                    timeRange === label
                      ? "bg-brand-700 text-white"
                      : "text-stone-600 hover:bg-stone-50"
                  }`}
                >
                  {label.toUpperCase()}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              {["revenue", "users", "listings", "ledger"].map((report) => (
                <a
                  key={report}
                  href={`/api/admin/analytics/export?report=${report}&range=${timeRange}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-lg border border-stone-200 bg-white text-xs font-medium text-stone-600 hover:bg-stone-50 transition-colors"
                >
                  Export {report.charAt(0).toUpperCase() + report.slice(1)}
                </a>
              ))}
            </div>
          </div>

          {isLoadingAnalytics ? (
            <div className="py-20 text-center text-stone-400 text-xs">
              Loading analytics…
            </div>
          ) : (
            <>
              {/* Summary cards with sparklines */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-[18px] border border-stone-200 bg-white p-5 space-y-3">
                  <div className="flex items-center justify-between text-xs text-stone-400 uppercase tracking-wider font-bold">
                    <span>GMV</span>
                    <TrendUp className="h-4 w-4 text-brand-700" />
                  </div>
                  <div className="text-2xl font-semibold text-stone-900 tracking-tight">
                    {formatNaira((revenueAnalytics?.totals?.gmvKobo || 0))}
                  </div>
                  <div className="flex items-center gap-1 text-[11px]">
                    <span className={`
                      text-xs font-medium ${(revenueAnalytics?.totals?.gmvKobo || 0) > 0 ? "text-emerald-600" : "text-stone-500"}
                    `}>
                      ▲ {(revenueAnalytics?.totals?.transactionCount || 0)} trades
                    </span>
                  </div>
                  <div className="h-1 w-full bg-stone-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-brand-700"
                      style={{ width: `${Math.min(100, ((revenueAnalytics?.totals?.gmvKobo || 0) / 100000000) * 100)}%` }}
                    />
                  </div>
                </div>

                <div className="rounded-[18px] border border-stone-200 bg-white p-5 space-y-3">
                  <div className="flex items-center justify-between text-xs text-stone-400 uppercase tracking-wider font-bold">
                    <span>Platform Revenue</span>
                    <CreditCard className="h-4 w-4 text-brand-700" />
                  </div>
                  <div className="text-2xl font-semibold text-stone-900 tracking-tight">
                    {formatNaira((revenueAnalytics?.totals?.commissionKobo || 0))}
                  </div>
                  <div className="flex items-center gap-1 text-[11px]">
                    <span className="text-xs font-medium text-stone-500">
                      10% commission on completed trades
                    </span>
                  </div>
                  <div className="h-1 w-full bg-stone-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-brand-700"
                      style={{ width: `${Math.min(100, ((revenueAnalytics?.totals?.commissionKobo || 0) / 10000000) * 100)}%` }}
                    />
                  </div>
                </div>

                <div className="rounded-[18px] border border-stone-200 bg-white p-5 space-y-3">
                  <div className="flex items-center justify-between text-xs text-stone-400 uppercase tracking-wider font-bold">
                    <span>New Users</span>
                    <Users className="h-4 w-4 text-brand-700" />
                  </div>
                  <div className="text-2xl font-semibold text-stone-900 tracking-tight">
                    {(usersAnalytics?.totals?.totalUsers || 0).toLocaleString()}
                  </div>
                  <div className="flex items-center gap-1 text-[11px]">
                    <span className="text-xs font-medium text-emerald-600">
                      ▲ {(usersAnalytics?.totals?.verifiedUsers || 0)} verified
                    </span>
                  </div>
                  <div className="h-1 w-full bg-stone-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-brand-700"
                      style={{ width: `${Math.min(100, ((usersAnalytics?.totals?.totalUsers || 0) / 1000) * 100)}%` }}
                    />
                  </div>
                </div>

                <div className="rounded-[18px] border border-stone-200 bg-white p-5 space-y-3">
                  <div className="flex items-center justify-between text-xs text-stone-400 uppercase tracking-wider font-bold">
                    <span>Active Listings</span>
                    <Package className="h-4 w-4 text-brand-700" />
                  </div>
                  <div className="text-2xl font-semibold text-stone-900 tracking-tight">
                    {(marketplaceAnalytics?.totals?.activeListings || 0).toLocaleString()}
                  </div>
                  <div className="flex items-center gap-1 text-[11px]">
                    <span className="text-xs font-medium text-stone-500">
                      {(marketplaceAnalytics?.totals?.conversionRate || 0)}% sell-through
                    </span>
                  </div>
                  <div className="h-1 w-full bg-stone-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-brand-700"
                      style={{ width: `${Math.min(100, ((marketplaceAnalytics?.totals?.activeListings || 0) / 500) * 100)}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Revenue trend chart */}
                <div className="lg:col-span-2 rounded-[18px] border border-stone-200 bg-white p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-semibold text-stone-900">GMV Trend</h3>
                      <p className="text-xs text-stone-500">
                        Gross merchandise value by day (₦)
                      </p>
                    </div>
                  </div>
                  <div className="h-48 flex items-end justify-between gap-1 px-2 border-b border-stone-100 pb-4">
                    {(revenueAnalytics?.gmvByDay || []).map((d: any) => (
                      <div key={d.date} className="flex flex-col items-center gap-1">
                        <div
                          className="w-full rounded-t bg-brand-700 shadow-sm"
                          style={{ height: `${Math.max(20, (d.gmvKobo / Math.max(1, Math.max(...(revenueAnalytics?.gmvByDay?.map((x: any) => x.gmvKobo) || [0])))) * 100)}%` }}
                        />
                        <span className="text-[10px] text-stone-400">{d.date.slice(5)}</span>
                        <span className="text-[10px] font-semibold text-stone-900">₦{d.gmvNaira}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Commission trend */}
                <div className="lg:col-span-2 rounded-[18px] border border-stone-200 bg-white p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-semibold text-stone-900">Platform Commission Trend</h3>
                      <p className="text-xs text-stone-500">
                        10% platform revenue by day (₦)
                      </p>
                    </div>
                  </div>
                  <div className="h-48 flex items-end justify-between gap-1 px-2 border-b border-stone-100 pb-4">
                    {(revenueAnalytics?.commissionByDay || []).map((d: any) => (
                      <div key={d.date} className="flex flex-col items-center gap-1">
                        <div
                          className="w-full rounded-t bg-amber-500 shadow-sm"
                          style={{ height: `${Math.max(20, (d.gmvKobo / Math.max(1, Math.max(...(revenueAnalytics?.commissionByDay?.map((x: any) => x.gmvKobo) || [0])))) * 100)}%` }}
                        />
                        <span className="text-[10px] text-stone-400">{d.date.slice(5)}</span>
                        <span className="text-[10px] font-semibold text-stone-900">₦{d.gmvNaira}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* User growth */}
                <div className="rounded-[18px] border border-stone-200 bg-white p-6 space-y-4">
                  <div>
                    <h3 className="text-sm font-semibold text-stone-900">User Growth</h3>
                    <p className="text-xs text-stone-500">
                      New sign-ups by day
                    </p>
                  </div>
                  <div className="h-48 flex items-end justify-between gap-1 px-2 border-b border-stone-100 pb-4">
                    {(usersAnalytics?.signupsByDay || []).map((d: any) => (
                      <div key={d.date} className="flex flex-col items-center gap-1">
                        <div
                          className="w-full rounded-t bg-brand-500 shadow-sm"
                          style={{ height: `${Math.max(20, (d.total / Math.max(1, Math.max(...(usersAnalytics?.signupsByDay?.map((x: any) => x.total) || [0])))) * 100)}%` }}
                        />
                        <span className="text-[10px] text-stone-400">{d.date.slice(5)}</span>
                        <span className="text-[10px] font-semibold text-stone-900">{d.total}</span>
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-[11px]">
                    <div className="text-center p-2 rounded bg-stone-50">
                      <div className="text-stone-900 font-bold">{usersAnalytics?.totals?.totalUsers || 0}</div>
                      <div className="text-stone-500">Total</div>
                    </div>
                    <div className="text-center p-2 rounded bg-stone-50">
                      <div className="text-emerald-600 font-bold">{usersAnalytics?.totals?.verifiedUsers || 0}</div>
                      <div className="text-stone-500">Verified</div>
                    </div>
                    <div className="text-center p-2 rounded bg-stone-50">
                      <div className="text-brand-600 font-bold">{usersAnalytics?.totals?.sellerCount || 0}</div>
                      <div className="text-stone-500">Sellers</div>
                    </div>
                  </div>
                </div>

                {/* Marketplace funnel */}
                <div className="rounded-[18px] border border-stone-200 bg-white p-6 space-y-4">
                  <div>
                    <h3 className="text-sm font-semibold text-stone-900">Listing Funnel</h3>
                    <p className="text-xs text-stone-500">
                      Views → listings → sold
                    </p>
                  </div>
                  <div className="space-y-3">
                    {[{
                      label: "Listings Created",
                      value: marketplaceAnalytics?.totals?.totalListings || 0,
                    }, {
                      label: "Active Listings",
                      value: marketplaceAnalytics?.totals?.activeListings || 0,
                    }, {
                      label: "Sold Listings",
                      value: marketplaceAnalytics?.totals?.soldListings || 0,
                    }].map((item) => (
                      <div key={item.label} className="flex items-center justify-between">
                        <span className="text-xs text-stone-600">{item.label}</span>
                        <span className="text-xs font-bold text-stone-900">{item.value.toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                  <div className="pt-2 border-t border-stone-100 space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-stone-500">Acceptance Rate</span>
                      <span className="text-stone-900 font-bold">{marketplaceAnalytics?.funnel?.acceptanceRate || 0}%</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-stone-500">Completion Rate</span>
                      <span className="text-stone-900 font-bold">{marketplaceAnalytics?.funnel?.completionRate || 0}%</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-stone-500">Avg Time to Sell</span>
                      <span className="text-stone-900 font-bold">{marketplaceAnalytics?.avgTimeToSellDays || 0} days</span>
                    </div>
                  </div>
                </div>

                {/* Operations health */}
                <div className="rounded-[18px] border border-stone-200 bg-white p-6 space-y-4">
                  <div>
                    <h3 className="text-sm font-semibold text-stone-900">Operations Health</h3>
                    <p className="text-xs text-stone-500">
                      Escrow, OTP, disputes
                    </p>
                  </div>
                  <div className="space-y-3">
                    {[{
                      label: "Active Escrow",
                      value: `₦${(operationsAnalytics?.escrow?.activeEscrowAmountNaira || 0).toLocaleString()}`,
                    }, {
                      label: "Escrow Aging",
                      value: `${operationsAnalytics?.escrow?.avgEscrowAgingDays || 0} days`,
                    }, {
                      label: "OTP Success Rate",
                      value: `${operationsAnalytics?.otp?.otpSuccessRate || 0}%`,
                    }, {
                      label: "Disputes",
                      value: operationsAnalytics?.disputes?.disputed || 0,
                    }].map((item) => (
                      <div key={item.label} className="flex items-center justify-between">
                        <span className="text-xs text-stone-600">{item.label}</span>
                        <span className="text-xs font-bold text-stone-900">{item.value}</span>
                      </div>
                    ))}
                  </div>
                  <div className="pt-2 border-t border-stone-100 space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-stone-500">Cancellations</span>
                      <span className="text-stone-900 font-bold">{operationsAnalytics?.cancellations?.total || 0}</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-stone-500">Collection Rate</span>
                      <span className="text-stone-900 font-bold">{operationsAnalytics?.collection?.completionRate || 0}%</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Category breakdown */}
              <div className="rounded-[18px] border border-stone-200 bg-white p-6 space-y-4">
                <div>
                  <h3 className="text-sm font-semibold text-stone-900">Category Distribution</h3>
                  <p className="text-xs text-stone-500">
                    Active listings by category
                  </p>
                </div>
                <div className="space-y-2">
                  {(marketplaceAnalytics?.categoryBreakdown || []).slice(0, 8).map((cat: any) => (
                    <div key={cat.category} className="flex items-center gap-3">
                      <span className="w-16 text-[11px] text-stone-600">{cat.category}</span>
                      <div className="flex-1 h-2 bg-stone-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-brand-700"
                          style={{ width: `${Math.min(100, (cat.count / Math.max(1, Math.max(...(marketplaceAnalytics?.categoryBreakdown?.map((c: any) => c.count) || [0])))) * 100)}%` }}
                        />
                      </div>
                      <span className="w-12 text-[11px] text-right text-stone-900 font-bold">{cat.count}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Compliance */}
              <div className="rounded-[18px] border border-stone-200 bg-white p-6 space-y-4">
                <div>
                  <h3 className="text-sm font-semibold text-stone-900">Compliance & Safety</h3>
                  <p className="text-xs text-stone-500">
                    KYC verification and moderation
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-100">
                    <div className="text-[10px] text-emerald-600 font-semibold uppercase tracking-wider">NIN Verified</div>
                    <div className="text-2xl font-bold text-emerald-900">{complianceAnalytics?.kyc?.ninVerified || 0}</div>
                  </div>
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-100">
                    <div className="text-[10px] text-amber-600 font-semibold uppercase tracking-wider">BVN Verified</div>
                    <div className="text-2xl font-bold text-amber-900">{complianceAnalytics?.kyc?.bvnVerified || 0}</div>
                  </div>
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-100">
                    <div className="text-[10px] text-rose-600 font-semibold uppercase tracking-wider">Moderation Violations</div>
                    <div className="text-2xl font-bold text-rose-900">{complianceAnalytics?.violations?.total || 0}</div>
                  </div>
                </div>
                <div className="space-y-2">
                  {(complianceAnalytics?.violations?.byType || []).map((v: any) => (
                    <div key={v.type} className="flex items-center justify-between text-xs p-2 rounded bg-stone-50">
                      <span className="text-stone-600 capitalize">{v.type.replace(/_/g, " ")}</span>
                      <span className="text-stone-900 font-bold">{v.count}</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </DashboardLayout>
  );
}
