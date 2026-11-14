"use client";

import { useState } from "react";
import { ShieldCheck, MapPin, CheckCircle, Handshake } from "@phosphor-icons/react";

const RECENT_TRANSACTIONS = [
  {
    id: "tx-1",
    location: "Ikeja City Mall, Lagos",
    item: "iPhone 14 Pro 128GB",
    amount: "₦720,000",
    time: "4 mins ago",
    status: "OTP Released",
  },
  {
    id: "tx-2",
    location: "Banex Plaza, Wuse II, Abuja",
    item: "MacBook Air M2 16GB",
    amount: "₦1,150,000",
    time: "18 mins ago",
    status: "Escrow Funded",
  },
  {
    id: "tx-3",
    location: "Commercial Avenue, Yaba, Lagos",
    item: "Sony WH-1000XM5 Headphones",
    amount: "₦285,000",
    time: "32 mins ago",
    status: "OTP Released",
  },
  {
    id: "tx-4",
    location: "GRA Phase 2, Port Harcourt",
    item: "PlayStation 5 Disc Edition",
    amount: "₦620,000",
    time: "45 mins ago",
    status: "Inspected & Paid",
  },
  {
    id: "tx-5",
    location: "Bodija, Ibadan",
    item: "iPad Pro 11-inch M1",
    amount: "₦540,000",
    time: "1 hour ago",
    status: "OTP Released",
  },
];

export function InteractiveP2PTicker() {
  const [isPaused, setIsPaused] = useState(false);

  return (
    <div className="w-full overflow-hidden border-y border-stone-200/80 bg-stone-50/80 py-3 backdrop-blur-xs select-none">
      <div className="mx-auto max-w-7xl px-4 flex items-center gap-3">
        {/* Pulse badge */}
        <div className="flex items-center gap-2 shrink-0 bg-white border border-stone-200 px-2.5 py-1 rounded-full shadow-xs">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600"></span>
          </span>
          <span className="text-[11px] font-medium text-stone-700">Live Escrow Activity</span>
        </div>

        {/* Marquee Ticker */}
        <div 
          className="relative flex overflow-x-hidden flex-1 mask-fade-edges"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onTouchStart={() => setIsPaused(true)}
          onTouchEnd={() => setIsPaused(false)}
        >
          <div 
            className={`flex items-center gap-6 whitespace-nowrap ${
              isPaused ? "animation-pause" : "animate-marquee"
            }`}
          >
            {[...RECENT_TRANSACTIONS, ...RECENT_TRANSACTIONS].map((tx, idx) => (
              <div
                key={`${tx.id}-${idx}`}
                className="inline-flex items-center gap-2 text-xs text-stone-600 bg-white/70 px-3 py-1 rounded-lg border border-stone-200/60 shadow-2xs hover:border-brand-300 transition-colors cursor-pointer"
              >
                <MapPin className="h-3.5 w-3.5 text-stone-400 shrink-0" />
                <span className="text-stone-700 font-medium">{tx.location}</span>
                <span className="text-stone-300">&bull;</span>
                <span className="text-stone-900 font-medium">{tx.item}</span>
                <span className="text-stone-300">&bull;</span>
                <span className="font-semibold text-brand-700">{tx.amount}</span>
                <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-1.5 py-0.2 text-[10px] font-medium text-emerald-700 border border-emerald-100">
                  <CheckCircle weight="fill" className="h-3 w-3 text-emerald-600" />
                  {tx.status}
                </span>
                <span className="text-[10px] text-stone-400">{tx.time}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

