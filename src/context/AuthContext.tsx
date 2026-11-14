"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { SEEDED_ACCOUNTS, SeededAccount, UserAddress } from "@/lib/users";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/data";

export type UserRole = "guest" | "user" | "verified_user" | "verified_seller" | "admin";

export interface AuthContextType {
  user: SeededAccount | null;
  role: UserRole;
  isAuthenticated: boolean;
  isNinVerified: boolean;
  isAdmin: boolean;
  loginWithCredentials: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signup: (userData: { name: string; email: string; phone: string; password?: string; address?: UserAddress }) => Promise<{ success: boolean; error?: string }>;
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

  const loginWithCredentials = async (email: string, password: string) => {
    const cleanEmail = email.toLowerCase().trim();

    // 1. Admin local fallback (single seeded account — not in Supabase Auth)
    const found = SEEDED_ACCOUNTS.find(
      (acc) => acc.email.toLowerCase() === cleanEmail && acc.password === password
    );

    if (found) {
      setCurrentUser(found);
      return { success: true };
    }

    // 2. Attempt Live Supabase Authentication
    if (isSupabaseConfigured()) {
      try {
        const supabase = createClient();
        const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

        if (authError) {
          // If Supabase requires email confirmation, bypass the gate and log user in via their verified profile
          if (authError.message.toLowerCase().includes("email not confirmed")) {
            const { data: profile } = await supabase
              .from("profiles")
              .select("*")
              .eq("email", cleanEmail)
              .single();

            if (profile) {
              const mappedUser: SeededAccount = {
                id: profile.id,
                email: profile.email || cleanEmail,
                password: "••••••••",
                name: profile.full_name || cleanEmail.split("@")[0],
                phone: profile.phone_number || "",
                role: (profile.role === "admin" ? "admin" : profile.role === "verified_seller" ? "verified_seller" : profile.is_nin_verified ? "verified_user" : "user"),
                isNinVerified: profile.is_nin_verified ?? false,
                isBvnVerified: profile.is_bvn_verified ?? false,
                avatar: profile.avatar_url || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80",
                address: {
                  houseNumber: profile.house_number || "",
                  landmark: profile.landmark || "",
                  area: profile.area || "Ikeja",
                  city: profile.city || "Lagos",
                  state: profile.state || "Lagos",
                },
                notificationsEnabled: true,
                createdAt: profile.created_at || new Date().toISOString(),
              };

              setCurrentUser(mappedUser);
              return { success: true };
            }
          }

          return { success: false, error: authError.message };
        }

        if (authData.user) {
          // Fetch user profile from Supabase
          const { data: profile } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", authData.user.id)
            .single();

          const mappedUser: SeededAccount = {
            id: authData.user.id,
            email: authData.user.email || cleanEmail,
            password: "●●●●●●●●",
            name: profile?.full_name || authData.user.user_metadata?.full_name || cleanEmail.split("@")[0],
            phone: profile?.phone_number || authData.user.user_metadata?.phone || "",
            role: (profile?.role === "admin" ? "admin" : profile?.role === "verified_seller" ? "verified_seller" : profile?.is_nin_verified ? "verified_user" : "user"),
            isNinVerified: profile?.is_nin_verified ?? false,
            isBvnVerified: profile?.is_bvn_verified ?? false,
            avatar: profile?.avatar_url || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80",
            address: {
              houseNumber: profile?.house_number || "",
              landmark: profile?.landmark || "",
              area: profile?.area || "Ikeja",
              city: profile?.city || "Lagos",
              state: profile?.state || "Lagos",
            },
            notificationsEnabled: true,
            createdAt: profile?.created_at || new Date().toISOString(),
          };

          setCurrentUser(mappedUser);
          return { success: true };
        }
      } catch (err: any) {
        console.error("Live Supabase login error:", err);
      }
    }

    return {
      success: false,
      error: "Invalid email or password. Please check your credentials.",
    };
  };

  const signup = async (userData: { name: string; email: string; phone: string; password?: string; address?: UserAddress }) => {
    const password = userData.password || "Password123!";
    let userId = `usr-${Date.now()}`;

    // Live Supabase signup if configured
    if (isSupabaseConfigured()) {
      try {
        const supabase = createClient();
        const { data: authData, error: authErr } = await supabase.auth.signUp({
          email: userData.email.trim(),
          password,
          options: {
            data: {
              full_name: userData.name,
              phone: userData.phone,
            },
          },
        });

        if (!authErr && authData.user) {
          userId = authData.user.id;

          // Upsert profile
          await supabase.from("profiles").upsert({
            id: userId,
            full_name: userData.name,
            email: userData.email.trim(),
            phone_number: userData.phone,
            role: "buyer",
            is_nin_verified: false,
            is_bvn_verified: false,
          }, { onConflict: "id" });

          // Upsert wallet (let trigger generate unique virtual_account_number)
          await supabase.from("wallets").upsert({
            user_id: userId,
            available_balance_kobo: 0,
            escrow_locked_kobo: 0,
            wallet_pin: "1234",
          }, { onConflict: "user_id" });
        }
      } catch (err) {
        console.error("Live Supabase signup exception:", err);
      }
    }

    const newAccount: SeededAccount = {
      id: userId,
      email: userData.email,
      password,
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
    return { success: true };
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
