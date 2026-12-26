"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";

interface CartItem {
  listingId: string;
  title: string;
  priceKobo: number;
  imageUrl: string;
  sellerName: string;
  addedAt: number;
}

interface CartContextType {
  cartItem: CartItem | null;
  cartCount: number;
  /** False until the saved bag has been read from this device. */
  isHydrated: boolean;
  addToCart: (item: CartItem) => void;
  clearCart: () => void;
  hasItem: (listingId: string) => boolean;
}

const CartContext = createContext<CartContextType | undefined>(undefined);
const STORAGE_KEY = "akube_cart_item";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cartItem, setCartItem] = useState<CartItem | null>(null);
  const [isHydrated, setIsHydrated] = useState(false);

  // Hydrate from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        setCartItem(JSON.parse(stored));
      }
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
    setIsHydrated(true);
  }, []);

  const addToCart = useCallback((item: CartItem) => {
    setCartItem(item);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(item));
    } catch {}
  }, []);

  const clearCart = useCallback(() => {
    setCartItem(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {}
  }, []);

  const hasItem = useCallback(
    (listingId: string) => cartItem?.listingId === listingId,
    [cartItem]
  );

  return (
    <CartContext.Provider
      value={{
        cartItem,
        cartCount: cartItem ? 1 : 0,
        isHydrated,
        addToCart,
        clearCart,
        hasItem,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}

