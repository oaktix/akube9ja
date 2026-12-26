import { NextResponse } from "next/server";
import { parseNaturalLanguageSearch } from "@/lib/openrouter";
import { getLiveListings } from "@/lib/supabase/data";
import { Listing } from "@/lib/types";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { prompt } = body;

    // Fetch live inventory from Supabase (Source of Truth)
    const liveListings = await getLiveListings();

    if (!prompt || typeof prompt !== "string" || !prompt.trim()) {
      return NextResponse.json({
        filters: { query: "", summaryExplanation: "Showing all active verified items." },
        resultsCount: liveListings.length,
        results: liveListings,
        hasExactMatches: true,
      });
    }

    const filters = await parseNaturalLanguageSearch(prompt.trim().slice(0, 300));

    // Filter live listings according to AI extracted parameters
    const results: Listing[] = liveListings.filter((item) => {
      // Query keyword match
      const queryWords = (filters.query || "").toLowerCase().split(/\s+/).filter(Boolean);
      const matchesQuery = queryWords.length === 0 || queryWords.some((w) =>
        item.title.toLowerCase().includes(w) ||
        item.description.toLowerCase().includes(w) ||
        (item.brand && item.brand.toLowerCase().includes(w)) ||
        item.category.toLowerCase().includes(w)
      );

      // Category match
      const matchesCategory = !filters.category || item.category.toLowerCase() === filters.category.toLowerCase();

      // State location match
      const matchesState = !filters.state || (item.state && item.state.toLowerCase().includes(filters.state.toLowerCase()));

      // Max price match
      const matchesMaxPrice = !filters.maxPriceKobo || item.priceKobo <= filters.maxPriceKobo;

      // Min price match
      const matchesMinPrice = !filters.minPriceKobo || item.priceKobo >= filters.minPriceKobo;

      return matchesQuery && matchesCategory && matchesState && matchesMaxPrice && matchesMinPrice;
    });

    return NextResponse.json({
      filters,
      resultsCount: results.length,
      results, // Strict match: empty array if no matches found
      hasExactMatches: results.length > 0,
    });
  } catch (err: any) {
    console.error("Error in AI search route:", err);
    return NextResponse.json({
      filters: { query: "", summaryExplanation: "Unable to process AI search." },
      resultsCount: 0,
      results: [],
      hasExactMatches: false,
    });
  }
}
