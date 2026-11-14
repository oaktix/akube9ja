"use client";

import React from "react";

export function Skeleton({
  className = "",
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`animate-pulse rounded-xl bg-stone-200/80 ${className}`}
      {...props}
    />
  );
}

// Product Card Skeleton for Marketplace and Listings
export function ProductCardSkeleton() {
  return (
    <div className="rounded-[18px] border border-stone-200 bg-white p-4 space-y-3 shadow-xs">
      <Skeleton className="h-44 w-full rounded-2xl" />
      <div className="space-y-2 pt-1">
        <div className="flex items-center justify-between">
          <Skeleton className="h-4 w-20 rounded-md" />
          <Skeleton className="h-4 w-12 rounded-md" />
        </div>
        <Skeleton className="h-5 w-4/5 rounded-md" />
        <Skeleton className="h-4 w-1/2 rounded-md" />
        <div className="flex items-center justify-between pt-2 border-t border-stone-100">
          <Skeleton className="h-6 w-28 rounded-md" />
          <Skeleton className="h-8 w-20 rounded-xl" />
        </div>
      </div>
    </div>
  );
}

// Metric Stat Card Skeleton for Dashboards
export function MetricCardSkeleton() {
  return (
    <div className="rounded-[18px] border border-stone-200 bg-white p-5 space-y-2 shadow-xs">
      <div className="flex items-center justify-between">
        <Skeleton className="h-3 w-28 rounded-md" />
        <Skeleton className="h-8 w-8 rounded-xl" />
      </div>
      <Skeleton className="h-8 w-36 rounded-lg" />
      <Skeleton className="h-3 w-48 rounded-md" />
    </div>
  );
}

// Table Row Skeleton for Ledger and Compliance tables
export function TableRowSkeleton({ cols = 5 }: { cols?: number }) {
  return (
    <tr className="border-b border-stone-100">
      {Array.from({ length: cols }).map((_, i) => (
        <td key={i} className="py-4 px-4">
          <Skeleton className={`h-4 ${i === 0 ? "w-20" : i === 1 ? "w-36" : "w-24"} rounded-md`} />
        </td>
      ))}
    </tr>
  );
}

// Chat Message Skeleton
export function ChatMessageSkeleton({ isMe = false }: { isMe?: boolean }) {
  return (
    <div className={`flex flex-col ${isMe ? "items-end" : "items-start"} space-y-1`}>
      <Skeleton className="h-3 w-20 rounded-md" />
      <Skeleton className={`h-12 ${isMe ? "w-64 rounded-tr-xs" : "w-72 rounded-tl-xs"} rounded-2xl`} />
    </div>
  );
}

// Dashboard Page Skeleton with Sidebar & Main Grid
export function DashboardPageSkeleton() {
  return (
    <div className="min-h-screen bg-[#F8F9FA] flex">
      {/* Sidebar skeleton */}
      <div className="hidden lg:block w-20 border-r border-stone-200 bg-white p-4 space-y-6">
        <Skeleton className="h-10 w-10 rounded-xl mx-auto" />
        <div className="space-y-4 pt-4">
          <Skeleton className="h-8 w-8 rounded-xl mx-auto" />
          <Skeleton className="h-8 w-8 rounded-xl mx-auto" />
          <Skeleton className="h-8 w-8 rounded-xl mx-auto" />
          <Skeleton className="h-8 w-8 rounded-xl mx-auto" />
        </div>
      </div>

      {/* Main Canvas skeleton */}
      <div className="flex-1 flex flex-col">
        {/* Top header skeleton */}
        <div className="h-16 border-b border-stone-200 bg-white px-6 flex items-center justify-between">
          <div className="space-y-1.5">
            <Skeleton className="h-5 w-40 rounded-md" />
            <Skeleton className="h-3 w-60 rounded-md" />
          </div>
          <div className="flex items-center gap-3">
            <Skeleton className="h-9 w-48 rounded-xl hidden sm:block" />
            <Skeleton className="h-9 w-9 rounded-xl" />
            <Skeleton className="h-9 w-9 rounded-full" />
          </div>
        </div>

        {/* Operational Grid skeleton */}
        <div className="p-6 lg:p-8 grid grid-cols-1 xl:grid-cols-12 gap-8">
          <div className="xl:col-span-8 space-y-6">
            <Skeleton className="h-28 w-full rounded-[18px]" />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <MetricCardSkeleton />
              <MetricCardSkeleton />
              <MetricCardSkeleton />
            </div>
            <div className="rounded-[18px] border border-stone-200 bg-white p-6 space-y-4">
              <Skeleton className="h-6 w-48 rounded-md" />
              <div className="space-y-3">
                <Skeleton className="h-16 w-full rounded-2xl" />
                <Skeleton className="h-16 w-full rounded-2xl" />
                <Skeleton className="h-16 w-full rounded-2xl" />
              </div>
            </div>
          </div>

          <div className="xl:col-span-4 space-y-6">
            <Skeleton className="h-48 w-full rounded-[18px]" />
            <Skeleton className="h-64 w-full rounded-[18px]" />
          </div>
        </div>
      </div>
    </div>
  );
}


