"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

interface SavedItemsContextType {
  isSaved: (listingId: string) => boolean;
  /** Saves or unsaves a listing. Sends signed-out visitors to the login page. */
  toggleSaved: (listingId: string) => Promise<void>;
}

const SavedItemsContext = createContext<SavedItemsContextType | undefined>(undefined);

export function SavedItemsProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { user } = useAuth();
  const userId = user?.id;
  const [savedIds, setSavedIds] = useState<ReadonlySet<string>>(new Set());

  useEffect(() => {
    setSavedIds(new Set());
    if (!userId) return;

    let cancelled = false;
    fetch("/api/saved", { cache: "no-store" })
      .then((res) => res.json())
      .then((json) => {
        if (!cancelled && json.success) setSavedIds(new Set(json.listingIds));
      })
      .catch((err) => console.warn("Failed to load saved items:", err));
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const isSaved = useCallback((listingId: string) => savedIds.has(listingId), [savedIds]);

  const toggleSaved = async (listingId: string) => {
    if (!userId) {
      router.push("/login");
      return;
    }

    const saved = !savedIds.has(listingId);
    const apply = (value: boolean) =>
      setSavedIds((prev) => {
        const next = new Set(prev);
        if (value) next.add(listingId);
        else next.delete(listingId);
        return next;
      });

    apply(saved);
    try {
      const res = await fetch("/api/saved", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ listingId, saved }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
    } catch (err) {
      console.error("Failed to update saved item:", err);
      apply(!saved);
    }
  };

  return <SavedItemsContext.Provider value={{ isSaved, toggleSaved }}>{children}</SavedItemsContext.Provider>;
}

export function useSavedItems() {
  const ctx = useContext(SavedItemsContext);
  if (!ctx) throw new Error("useSavedItems must be used inside SavedItemsProvider");
  return ctx;
}
