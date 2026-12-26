"use client";

import { useState, useMemo, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  SlidersHorizontal,
  SquaresFour,
  ListDashes,
  MagnifyingGlass,
  ArrowsDownUp,
  Tag,
  ShieldCheck,
  X
} from "@phosphor-icons/react";
import { Listing } from "@/lib/types";
import { ProductCard } from "@/components/marketplace/ProductCard";
import { FilterDrawer, FilterState, MAX_PRICE_FILTER } from "@/components/marketplace/FilterDrawer";
import { EmptyState } from "@/components/ui/EmptyState";
import { AiSearchBar } from "@/components/marketplace/AiSearchBar";
import { getLiveListings } from "@/lib/supabase/data";
import { CATEGORIES } from "@/lib/data";

const categoryName = (id: string) => CATEGORIES.find((c) => c.id === id)?.name || id;

export default function MarketplacePage() {
  return (
    <Suspense>
      <MarketplaceContent />
    </Suspense>
  );
}

function MarketplaceContent() {
  const searchParams = useSearchParams();
  const [allListings, setAllListings] = useState<Listing[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [layout, setLayout] = useState<"grid" | "list">("grid");
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [sortBy, setSortBy] = useState<"newest" | "price_asc" | "price_desc" | "rating">("newest");
  const [appliedFilters, setAppliedFilters] = useState<FilterState | null>(null);
  const [stateFilter, setStateFilter] = useState("All");
  const [listingCategories, setListingCategories] = useState<string[]>([]);

  // Links from the footer, home page and search bar arrive as ?cat=, ?search= and ?state=
  useEffect(() => {
    setSelectedCategory(searchParams.get("cat") || searchParams.get("category") || "all");
    setSearchQuery(searchParams.get("search") || "");
    setStateFilter(searchParams.get("state") || "All");
  }, [searchParams]);

  // Sync strictly with live database (Source of Truth - No Mock Fallbacks)
  useEffect(() => {
    async function loadListings() {
      setIsLoading(true);
      try {
        const live = await getLiveListings();
        setAllListings(live || []);
        // Derive categories from live listings
        if (live) {
          const cats = [...new Set(live.map((l) => l.category).filter(Boolean))];
          setListingCategories(cats);
          if (!selectedCategory && cats.length > 0) setSelectedCategory(cats[0]);
        }
      } catch (err) {
        console.error("Error loading live listings:", err);
        setAllListings([]);
      } finally {
        setIsLoading(false);
      }
    }
    loadListings();
  }, []);

  // Filter & Sort Logic
  const filteredListings = useMemo(() => {
    return allListings.filter((item) => {
      // Exclude deleted, removed, or sold items
      if (
        item.status === "removed" ||
        (item.status as string) === "deleted" ||
        item.status === "sold"
      ) {
        return false;
      }

      // Search
      if (
        searchQuery &&
        !item.title.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !item.description.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !item.brand?.toLowerCase().includes(searchQuery.toLowerCase())
      ) {
        return false;
      }

      // Category
      if (selectedCategory !== "all" && item.category !== selectedCategory) {
        return false;
      }

      if (stateFilter !== "All" && item.state !== stateFilter) {
        return false;
      }

      // Applied drawer filters
      if (appliedFilters) {
        if (appliedFilters.state !== "All" && item.state !== appliedFilters.state) {
          return false;
        }
        if (appliedFilters.category !== "all" && item.category !== appliedFilters.category) {
          return false;
        }
        if (appliedFilters.condition !== "All" && item.condition !== appliedFilters.condition) {
          return false;
        }
        if (appliedFilters.maxPrice < MAX_PRICE_FILTER && item.priceKobo / 100 > appliedFilters.maxPrice) {
          return false;
        }
        if (
          appliedFilters.brand.length > 0 &&
          !appliedFilters.brand.some((b) => `${item.brand || ""} ${item.title}`.toLowerCase().includes(b.toLowerCase()))
        ) {
          return false;
        }
      }

      return true;
    }).sort((a, b) => {
      if (sortBy === "price_asc") return a.priceKobo - b.priceKobo;
      if (sortBy === "price_desc") return b.priceKobo - a.priceKobo;
      if (sortBy === "rating") return b.seller.rating - a.seller.rating;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [allListings, searchQuery, selectedCategory, stateFilter, appliedFilters, sortBy]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6 min-h-screen bg-[#f5f5f7]">
      {/* Page Header (Figma 2:733 Big Headline) */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-stone-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-semibold text-stone-900">
              Marketplace Catalog
            </h1>
            <span className="rounded-full bg-brand-100 px-2.5 py-0.5 text-xs font-semibold text-brand-800">
              {filteredListings.length} Active Items
            </span>
          </div>
          <p className="text-xs text-stone-500 mt-1">
            Browse inspected pre-owned devices, furniture, and fashion across Nigeria.
          </p>
        </div>

        {/* View toggles & Filter button */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setIsFilterOpen(true)}
            className="flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-medium text-stone-800 shadow-xs hover:border-brand-600 hover:text-brand-700 transition-colors active:scale-[0.98]"
          >
            <SlidersHorizontal className="h-4 w-4 text-brand-700" />
            <span>Filters</span>
            {appliedFilters && (
              <span className="flex h-2 w-2 rounded-full bg-brand-600" />
            )}
          </button>

          {/* Sort selector */}
          <div className="relative flex items-center">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-medium text-stone-800 shadow-xs focus:outline-none focus:border-brand-700"
            >
              <option value="newest">Sort: Newest</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="rating">Top Rated Sellers</option>
            </select>
          </div>

          {/* Grid vs List toggle */}
          <div className="flex items-center rounded-full border border-stone-200 bg-white p-1">
            <button
              onClick={() => setLayout("grid")}
              className={`rounded-full p-1.5 transition-all active:scale-[0.95] ${layout === "grid"
                ? "bg-brand-50 text-brand-700"
                : "text-stone-400 hover:text-stone-700"
                }`}
              title="Grid view"
            >
              <SquaresFour weight="bold" className="h-4 w-4" />
            </button>
            <button
              onClick={() => setLayout("list")}
              className={`rounded-full p-1.5 transition-all active:scale-[0.95] ${layout === "list"
                ? "bg-brand-50 text-brand-700"
                : "text-stone-400 hover:text-stone-700"
                }`}
              title="List view"
            >
              <ListDashes weight="bold" className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* AI Search Bar with 'Ask AI' button (Natural language query parser) */}
      <AiSearchBar
        key={searchParams.toString()}
        initialQuery={searchQuery || searchParams.get("search") || ""}
        initialState={searchParams.get("state") || "All"}
        className="w-full"
      />

      {/* Category Pills (Figma 2:830 Tag/Ordinary) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none" data-lenis-prevent>
        {["all", ...listingCategories].map((cat) => {
          const isActive = selectedCategory === cat;
          return (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-full px-4 py-2 text-xs font-medium whitespace-nowrap transition-all ${isActive
                ? "bg-stone-900 text-white shadow-sm"
                : "border border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
                }`}
            >
              {categoryName(cat)}
            </button>
          );
        })}
      </div>

      {/* Active filter chips */}
      {appliedFilters && (
        <div className="flex items-center gap-2 text-xs text-stone-500">
          <span>Active filters:</span>
          {appliedFilters.state !== "All" && (
            <span className="inline-flex items-center gap-1 rounded-full bg-stone-200 px-2.5 py-0.5 font-medium text-stone-800">
              State: {appliedFilters.state}
            </span>
          )}
          {appliedFilters.condition !== "All" && (
            <span className="inline-flex items-center gap-1 rounded-full bg-stone-200 px-2.5 py-0.5 font-medium text-stone-800">
              Condition: {appliedFilters.condition}
            </span>
          )}
          <button
            onClick={() => setAppliedFilters(null)}
            className="text-xs font-bold text-rose-600 hover:underline flex items-center gap-0.5 ml-2"
          >
            <X className="h-3 w-3" /> Clear filters
          </button>
        </div>
      )}

      {/* Product Feed */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div key={i} className="animate-pulse rounded-[18px] border border-stone-200 bg-white p-3 space-y-3">
              <div className="h-44 w-full bg-stone-100 rounded-[14px]" />
              <div className="space-y-2">
                <div className="h-4 bg-stone-100 rounded-md w-3/4" />
                <div className="h-4 bg-stone-100 rounded-md w-1/2" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredListings.length === 0 ? (
        <EmptyState
          icon={MagnifyingGlass}
          title="No verified pre-loved items found"
          description="There are currently no listings matching your criteria in the marketplace. Check back soon or list an item to start selling."
          secondaryAction={{
            label: "Reset All Filters",
            onClick: () => {
              setSearchQuery("");
              setSelectedCategory("all");
              setStateFilter("All");
              setAppliedFilters(null);
            },
          }}
          suggestions={[
            { label: "MacBook", onClick: (v) => setSearchQuery(v) },
            { label: "PlayStation", onClick: (v) => setSearchQuery(v) },
            { label: "iPhone", onClick: (v) => setSearchQuery(v) },
            { label: "Drone", onClick: (v) => setSearchQuery(v) },
          ]}
        />
      ) : (
        <div
          className={
            layout === "grid"
              ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
              : "space-y-4"
          }
        >
          {filteredListings.map((listing) => (
            <ProductCard key={listing.id} listing={listing} layout={layout} />
          ))}
        </div>
      )}

      {/* Filter Drawer */}
      <FilterDrawer
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        onApply={(filters) => setAppliedFilters(filters)}
      />
    </div>
  );
}


