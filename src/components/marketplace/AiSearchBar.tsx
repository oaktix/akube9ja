"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { 
  MagnifyingGlass, 
  Sparkle, 
  MapPin, 
  X, 
  ArrowRight, 
  CircleNotch,
  ShieldCheck,
  CheckCircle,
  Tag
} from "@phosphor-icons/react";
import { NIGERIAN_STATES } from "@/lib/data";
import { Listing } from "@/lib/types";
import { formatNaira } from "@/lib/utils";
import Link from "next/link";

interface AiSearchBarProps {
  initialQuery?: string;
  initialState?: string;
  onAiResults?: (results: Listing[], explanation: string) => void;
  className?: string;
}

export function AiSearchBar({
  initialQuery = "",
  initialState = "All",
  onAiResults,
  className = "",
}: AiSearchBarProps) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [selectedState, setSelectedState] = useState(initialState);
  const [isLoading, setIsLoading] = useState(false);
  const [showAiModal, setShowAiModal] = useState(false);
  const [aiExplanation, setAiExplanation] = useState("");
  const [aiResults, setAiResults] = useState<Listing[]>([]);
  const [extractedFilters, setExtractedFilters] = useState<any>(null);

  const handleSearch = async (e?: React.FormEvent, isAiDirect = false) => {
    if (e) e.preventDefault();
    if (!query.trim()) {
      router.push(`/marketplace${selectedState !== "All" ? `?state=${encodeURIComponent(selectedState)}` : ""}`);
      return;
    }

    // If query looks like natural language (longer query or "under", "in", "with", "clean", or explicit Ask AI button clicked)
    const isNaturalQuery = isAiDirect || query.split(" ").length > 2 || /under|below|budget|clean|tokunbo|in\s+/i.test(query);

    if (isNaturalQuery) {
      try {
        setIsLoading(true);
        const res = await fetch("/api/ai/search", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt: `${query}${selectedState !== "All" ? ` in ${selectedState}` : ""}` }),
        });

        if (res.ok) {
          const data = await res.json();
          setAiExplanation(data.filters?.summaryExplanation || "Found matching listings based on your prompt.");
          setAiResults(data.results || []);
          setExtractedFilters(data.filters);
          setShowAiModal(true);

          if (onAiResults) {
            onAiResults(data.results, data.filters?.summaryExplanation);
          }
          return;
        }
      } catch (err) {
        console.error("AI search failed:", err);
      } finally {
        setIsLoading(false);
      }
    }

    // Default keyword navigation
    const params = new URLSearchParams();
    if (query.trim()) params.set("search", query.trim());
    if (selectedState !== "All") params.set("state", selectedState);
    router.push(`/marketplace?${params.toString()}`);
  };

  return (
    <>
      <form
        onSubmit={(e) => handleSearch(e, false)}
        className={`relative flex flex-col sm:flex-row items-center gap-2 rounded-2xl border-2 border-brand-500/30 bg-white p-2 shadow-lg focus-within:border-brand-600 transition-all ${className}`}
      >
        {/* Search input with Sparkle / Magnifying Glass */}
        <div className="relative flex-1 w-full flex items-center">
          <MagnifyingGlass weight="bold" className="absolute left-3.5 h-4 w-4 text-stone-400" />
          <input
            type="text"
            placeholder="Try: 'Find an iPhone under 300k in Ikeja with good battery'..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full rounded-xl py-2.5 pl-10 pr-3 text-xs sm:text-sm text-stone-900 placeholder-stone-400 focus:outline-none bg-transparent"
          />
        </div>

        {/* State selector */}
        <div className="relative w-full sm:w-auto flex items-center border-t sm:border-t-0 sm:border-l border-stone-200 pt-2 sm:pt-0 sm:pl-2">
          <MapPin weight="bold" className="absolute left-2 h-3.5 w-3.5 text-brand-600" />
          <select
            value={selectedState}
            onChange={(e) => setSelectedState(e.target.value)}
            className="w-full sm:w-32 rounded-xl py-2.5 pl-7 pr-3 text-xs font-semibold text-stone-700 bg-stone-50 focus:outline-none cursor-pointer"
          >
            <option value="All">All States</option>
            {NIGERIAN_STATES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        {/* Action Buttons: "Ask AI" + Search */}
        <div className="flex items-center gap-1.5 w-full sm:w-auto">
          {/* Ask AI Button (Replaces camera search) */}
          <button
            type="button"
            onClick={() => handleSearch(undefined, true)}
            disabled={isLoading}
            className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-brand-600 to-amber-500 px-3.5 py-3 text-xs font-bold text-white shadow-sm hover:opacity-95 transition-opacity shrink-0"
            title="Search with Natural Language AI"
          >
            {isLoading ? (
              <CircleNotch weight="bold" className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkle weight="fill" className="h-4 w-4 text-yellow-200 animate-pulse" />
            )}
            <span>Ask AI</span>
          </button>

          {/* Standard Search Submit Button */}
          <button
            type="submit"
            className="rounded-xl bg-stone-900 px-4 py-3 text-xs font-bold text-white shadow-sm hover:bg-black transition-colors flex items-center justify-center gap-1.5 shrink-0"
          >
            <span>Search</span>
            <ArrowRight weight="bold" className="h-3.5 w-3.5" />
          </button>
        </div>
      </form>

      {/* AI Search Results Modal */}
      {showAiModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200"
        >
          <div className="relative w-full max-w-2xl max-h-[90vh] overflow-hidden rounded-3xl border border-brand-200 bg-white shadow-2xl flex flex-col">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-stone-200 p-5 bg-gradient-to-r from-brand-50 to-amber-50/50">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
                  <Sparkle weight="fill" className="h-5 w-5 text-yellow-200" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-stone-900 flex items-center gap-2">
                    <span>Akube9ja AI Assistant</span>
                    <span className="rounded-full bg-brand-100 text-brand-800 text-[10px] font-mono font-bold px-2 py-0.5">
                      Smart NLP Search
                    </span>
                  </h3>
                  <p className="text-[11px] text-stone-500">
                    Parsed prompt into verified marketplace filters
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowAiModal(false)}
                className="rounded-full p-2 text-stone-400 hover:bg-stone-200 hover:text-stone-700 transition-colors"
              >
                <X weight="bold" className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 overflow-y-auto space-y-4">
              {/* AI Understanding Callout */}
              <div className="rounded-2xl border border-brand-200 bg-brand-50/70 p-4 space-y-2">
                <div className="flex items-start gap-2.5">
                  <ShieldCheck weight="fill" className="h-5 w-5 text-brand-700 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-xs font-black uppercase tracking-wider text-brand-950">
                      What the AI Understood:
                    </h4>
                    <p className="text-xs text-brand-900 mt-1 leading-relaxed">
                      {aiExplanation}
                    </p>
                  </div>
                </div>

                {/* Extracted Filter Badges */}
                {extractedFilters && (
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-brand-200/60">
                    {extractedFilters.query && (
                      <span className="rounded-lg bg-white border border-brand-200 px-2 py-1 text-[11px] font-bold text-stone-700">
                        Item: <strong className="text-brand-700">{extractedFilters.query}</strong>
                      </span>
                    )}
                    {extractedFilters.maxPriceKobo && (
                      <span className="rounded-lg bg-white border border-brand-200 px-2 py-1 text-[11px] font-bold text-stone-700">
                        Budget: <strong className="text-emerald-700">{formatNaira(extractedFilters.maxPriceKobo)}</strong>
                      </span>
                    )}
                    {extractedFilters.state && (
                      <span className="rounded-lg bg-white border border-brand-200 px-2 py-1 text-[11px] font-bold text-stone-700">
                        State: <strong className="text-brand-700">{extractedFilters.state}</strong>
                      </span>
                    )}
                    {extractedFilters.category && (
                      <span className="rounded-lg bg-white border border-brand-200 px-2 py-1 text-[11px] font-bold text-stone-700 capitalize">
                        Category: <strong className="text-brand-700">{extractedFilters.category}</strong>
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Matched Listings */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-xs font-black uppercase tracking-wider text-stone-500">
                    Matching Verified Listings ({aiResults.length})
                  </h4>
                  <span className="text-[11px] text-stone-400">
                    Physical handshake inspection ready
                  </span>
                </div>

                {aiResults.length === 0 ? (
                  <div className="rounded-2xl border border-stone-200 bg-stone-50 p-6 text-center space-y-2">
                    <Tag weight="bold" className="mx-auto h-8 w-8 text-stone-400" />
                    <p className="text-xs font-bold text-stone-700">No exact match for this prompt</p>
                    <p className="text-[11px] text-stone-500">Try broadening your budget or changing the target state.</p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {aiResults.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-2xl border border-stone-200 bg-white p-3.5 hover:border-brand-400 transition-all flex items-center justify-between gap-3 shadow-xs"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={item.images[0]}
                            alt={item.title}
                            className="h-14 w-14 rounded-xl object-cover border border-stone-200 shrink-0"
                          />
                          <div className="min-w-0">
                            <h5 className="text-xs font-semibold text-stone-900 truncate">
                              {item.title}
                            </h5>
                            <p className="text-[11px] text-stone-500 flex items-center gap-1.5 mt-0.5">
                              <MapPin weight="bold" className="h-3 w-3 text-brand-600" />
                              <span>{item.neighborhood || item.lga}, {item.state}</span>
                              <span>&bull;</span>
                              <span className="font-bold text-stone-700">{item.condition}</span>
                            </p>
                            <span className="text-xs font-semibold text-brand-700 mt-1 block">
                              {formatNaira(item.priceKobo)}
                            </span>
                          </div>
                        </div>

                        <Link
                          href={`/item/${item.id}`}
                          onClick={() => setShowAiModal(false)}
                          className="rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-black transition-colors shrink-0 flex items-center gap-1"
                        >
                          <span>View Item</span>
                          <ArrowRight weight="bold" className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="border-t border-stone-200 p-4 bg-stone-50 flex items-center justify-between">
              <span className="text-[11px] text-stone-500">
                Powered by Akube9ja Natural Language Search
              </span>
              <button
                onClick={() => {
                  setShowAiModal(false);
                  const params = new URLSearchParams();
                  if (extractedFilters?.query) params.set("search", extractedFilters.query);
                  if (extractedFilters?.state) params.set("state", extractedFilters.state);
                  if (extractedFilters?.category) params.set("category", extractedFilters.category);
                  router.push(`/marketplace?${params.toString()}`);
                }}
                className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-bold text-white hover:bg-brand-700 transition-colors"
              >
                Open in Full Catalog
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}


