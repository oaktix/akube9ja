"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { SEEDED_ACCOUNTS, SeededAccount, UserAddress } from "@/lib/users";

export type UserRole = "guest" | "user" | "verified_user" | "verified_seller" | "admin";

export interface AuthContextType {
  user: SeededAccount | null;
  role: UserRole;
  isAuthenticated: boolean;
  isNinVerified: boolean;
  isAdmin: boolean;
  loginWithCredentials: (email: string, password: string) => { success: boolean; error?: string };
  signup: (userData: { name: string; email: string; phone: string; address?: UserAddress }) => void;
  updateProfile: (updates: {
    name?: string;
    avatar?: string;
    email?: string;
    phone?: string;
    address?: UserAddress;
    notificationsEnabled?: boolean;
  }) => { success: boolean; error?: string };
  deleteAccount: () => void;
  logout: () => void;
  switchRole: (role: UserRole) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();

  // Load from localStorage or default to verified seller for previewing dashboard features
  const [currentUser, setCurrentUser] = useState<SeededAccount | null>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("akube9ja_user");
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch (e) {
          // ignore
        }
      }
    }
    return null; // By default, all accounts are logged out
  });

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem("akube9ja_user", JSON.stringify(currentUser));
    } else {
      localStorage.removeItem("akube9ja_user");
    }
  }, [currentUser]);

  const role: UserRole = currentUser?.role || "guest";
  const isAuthenticated = !!currentUser;
  const isNinVerified = currentUser?.isNinVerified || false;
  const isAdmin = currentUser?.role === "admin";

  const loginWithCredentials = (email: string, password: string) => {
    const cleanEmail = email.toLowerCase().trim();
    const found = SEEDED_ACCOUNTS.find(
      (acc) => acc.email.toLowerCase() === cleanEmail && acc.password === password
    );

    if (found) {
      setCurrentUser(found);
      return { success: true };
    }

    return {
      success: false,
      error: "Invalid email or password. Please check your credentials.",
    };
  };

  const signup = (userData: { name: string; email: string; phone: string; address?: UserAddress }) => {
    const newAccount: SeededAccount = {
      id: `usr-${Date.now()}`,
      email: userData.email,
      password: "Password123!",
      name: userData.name,
      phone: userData.phone,
      role: "user",
      isNinVerified: false,
      isBvnVerified: false,
      avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80",
      address: userData.address || {
        houseNumber: "",
        landmark: "",
        area: "Ikeja",
        city: "Lagos",
        state: "Lagos",
      },
      notificationsEnabled: true,
      createdAt: new Date().toISOString(),
    };

    setCurrentUser(newAccount);
  };

  const updateProfile = (updates: {
    name?: string;
    avatar?: string;
    email?: string;
    phone?: string;
    address?: UserAddress;
    notificationsEnabled?: boolean;
  }) => {
    if (!currentUser) return { success: false, error: "Not logged in" };

    // Strict Rule: Once name is verified with NIN, it is immutable!
    if (currentUser.isNinVerified && updates.name && updates.name !== currentUser.name) {
      return {
        success: false,
        error: "Your legal name cannot be modified because your NIN has been verified.",
      };
    }

    const updated = {
      ...currentUser,
      ...updates,
      name: currentUser.isNinVerified ? currentUser.name : updates.name || currentUser.name,
      address: updates.address ? { ...currentUser.address, ...updates.address } : currentUser.address,
    };

    setCurrentUser(updated);
    return { success: true };
  };

  const deleteAccount = () => {
    setCurrentUser(null);
    router.push("/");
  };

  const logout = () => {
    setCurrentUser(null);
    router.push("/login");
  };

  const switchRole = (newRole: UserRole) => {
    if (newRole === "guest") {
      setCurrentUser(null);
      return;
    }
    const found = SEEDED_ACCOUNTS.find((acc) => acc.role === newRole);
    if (found) {
      setCurrentUser(found);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user: currentUser,
        role,
        isAuthenticated,
        isNinVerified,
        isAdmin,
        loginWithCredentials,
        signup,
        updateProfile,
        deleteAccount,
        logout,
        switchRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
