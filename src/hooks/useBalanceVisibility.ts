"use client";

import { useState, useEffect, useCallback } from "react";

const STORAGE_KEY = "akube9ja_hide_balance";
const SYNC_EVENT = "akube9ja:balance-visibility";

/**
 * Persists and synchronizes wallet balance visibility across dashboard and wallet views.
 */
export function useBalanceVisibility() {
  const [isBalanceHidden, setIsBalanceHidden] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === "true") {
        setIsBalanceHidden(true);
      }
    } catch {
      // ignore storage errors
    }

    const handleSync = (e: Event) => {
      const custom = e as CustomEvent<boolean>;
      if (typeof custom.detail === "boolean") {
        setIsBalanceHidden(custom.detail);
      }
    };

    window.addEventListener(SYNC_EVENT, handleSync);
    return () => window.removeEventListener(SYNC_EVENT, handleSync);
  }, []);

  const toggleBalanceVisibility = useCallback(() => {
    setIsBalanceHidden((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(STORAGE_KEY, String(next));
        window.dispatchEvent(new CustomEvent(SYNC_EVENT, { detail: next }));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  return { isBalanceHidden, toggleBalanceVisibility };
}
