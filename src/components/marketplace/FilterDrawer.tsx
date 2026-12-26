"use client";

import { useState, useEffect, useRef } from "react";
import gsap from "gsap";
import { X, SlidersHorizontal, Check } from "@phosphor-icons/react";
import { CATEGORIES, NIGERIAN_STATES } from "@/lib/data";

interface FilterDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onApply: (filters: FilterState) => void;
}

export interface FilterState {
  state: string;
  category: string;
  condition: string;
  minPrice: number;
  maxPrice: number;
  brand: string[];
}

/** At the top of the slider, price is not limited. */
export const MAX_PRICE_FILTER = 2000000;

const BRANDS = ["Apple", "Sony", "Samsung", "Herman Miller", "DJI", "Nike", "Dell", "HP"];
const CONDITIONS = ["All", "Brand new", "Like new", "Good", "Fair"];

export function FilterDrawer({ isOpen, onClose, onApply }: FilterDrawerProps) {
  const [selectedState, setSelectedState] = useState("All");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedCondition, setSelectedCondition] = useState("All");
  const [maxPrice, setMaxPrice] = useState(MAX_PRICE_FILTER);
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const backdropRef = useRef<HTMLDivElement>(null);
  const drawerPanelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const backdropEl = backdropRef.current;
    const panelEl = drawerPanelRef.current;
    if (!backdropEl || !panelEl) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(backdropEl, { opacity: 0 }, { opacity: 1, duration: 0.25, ease: "power2.out" });
      gsap.fromTo(panelEl, { x: "100%" }, { x: "0%", duration: 0.36, ease: "power3.out" });
    });

    return () => ctx.revert();
  }, [isOpen]);

  if (!isOpen) return null;

  const toggleBrand = (brand: string) => {
    if (selectedBrands.includes(brand)) {
      setSelectedBrands(selectedBrands.filter((b) => b !== brand));
    } else {
      setSelectedBrands([...selectedBrands, brand]);
    }
  };

  const handleApply = () => {
    onApply({
      state: selectedState,
      category: selectedCategory,
      condition: selectedCondition,
      minPrice: 0,
      maxPrice,
      brand: selectedBrands,
    });
    onClose();
  };

  const handleReset = () => {
    setSelectedState("All");
    setSelectedCategory("all");
    setSelectedCondition("All");
    setMaxPrice(2000000);
    setSelectedBrands([]);
  };

  return (
    <div
      ref={backdropRef}
      onClick={(e) => {
        if (e.target === backdropRef.current) onClose();
      }}
      className="fixed inset-0 z-50 overflow-hidden bg-stone-900/40 backdrop-blur-sm"
    >
      <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
        <div ref={drawerPanelRef} className="w-screen max-w-md bg-white shadow-2xl flex flex-col">
          {/* Header (Figma 2:847 Navigation Bar/Headline) */}
          <div className="flex items-center justify-between border-b border-stone-200 px-6 py-4">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-5 w-5 text-brand-700" />
              <h2 className="text-lg font-semibold text-stone-900">Filters</h2>
            </div>
            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Filter Body */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* Price Range Slider (Figma 2:822) */}
            <div>
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wider text-stone-500">
                  Price Range (Max)
                </label>
                <span className="text-sm font-semibold text-brand-700">
                  ₦{maxPrice.toLocaleString("en-NG")}
                </span>
              </div>
              <input
                type="range"
                min={10000}
                max={3000000}
                step={25000}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="mt-3 w-full accent-brand-700 cursor-pointer"
              />
              <div className="mt-1 flex justify-between text-[11px] text-stone-400">
                <span>₦10,000</span>
                <span>₦3,000,000+</span>
              </div>
            </div>

            {/* Condition Pills (Figma 2:830 Tag/Selected/Ordinary) */}
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-stone-500 block mb-2.5">
                Item Condition
              </label>
              <div className="flex flex-wrap gap-2">
                {CONDITIONS.map((cond) => {
                  const isSelected = selectedCondition === cond;
                  return (
                    <button
                      key={cond}
                      onClick={() => setSelectedCondition(cond)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                        isSelected
                          ? "bg-brand-700 text-white shadow-sm"
                          : "border border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100"
                      }`}
                    >
                      {cond}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Category Selector */}
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-stone-500 block mb-2.5">
                Category
              </label>
              <div className="grid grid-cols-2 gap-2">
                {CATEGORIES.map((cat) => {
                  const isSelected = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`flex items-center justify-between rounded-lg px-3 py-2 text-xs font-semibold text-left transition-all ${
                        isSelected
                          ? "border-2 border-brand-700 bg-brand-50 text-brand-900"
                          : "border border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100"
                      }`}
                    >
                      <span>{cat.name}</span>
                      {isSelected && <Check className="h-3.5 w-3.5 text-brand-700" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* State Location */}
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-stone-500 block mb-2">
                Location (State)
              </label>
              <select
                value={selectedState}
                onChange={(e) => setSelectedState(e.target.value)}
                className="w-full rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-semibold text-stone-800 focus:outline-none focus:border-brand-700"
              >
                <option value="All">All States in Nigeria</option>
                {NIGERIAN_STATES.map((state) => (
                  <option key={state} value={state}>
                    {state}
                  </option>
                ))}
              </select>
            </div>

            {/* Brand Checklist (Figma 2:864-2:873) */}
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-stone-500 block mb-2.5">
                Popular Brands
              </label>
              <div className="space-y-2">
                {BRANDS.map((brand) => {
                  const isChecked = selectedBrands.includes(brand);
                  return (
                    <label
                      key={brand}
                      className="flex items-center justify-between cursor-pointer rounded-lg px-2 py-1.5 hover:bg-stone-50 text-xs font-semibold text-stone-800"
                    >
                      <span>{brand}</span>
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleBrand(brand)}
                        className="h-4 w-4 rounded border-stone-300 text-brand-700 focus:ring-brand-700 accent-brand-700"
                      />
                    </label>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Footer Actions (Figma 2:828 Button/Primary/Inactive/Small & 2:829 Secondary) */}
          <div className="border-t border-stone-200 p-4 bg-stone-50 flex items-center gap-3">
            <button
              onClick={handleReset}
              className="flex-1 rounded-xl border border-stone-300 bg-white py-2.5 text-xs font-bold text-stone-700 hover:bg-stone-100 transition-colors"
            >
              Discard
            </button>
            <button
              onClick={handleApply}
              className="flex-1 rounded-xl bg-brand-700 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-brand-800 transition-colors"
            >
              Apply Filters
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}


