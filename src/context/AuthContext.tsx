"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { SEEDED_ACCOUNTS, SeededAccount, UserAddress } from "@/lib/users";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/data";
import { usePushSync } from "@/hooks/usePushSync";

export type UserRole = "guest" | "user" | "verified_user" | "verified_seller" | "admin";

export interface AuthContextType {
  user: SeededAccount | null;
  role: UserRole;
  isAuthenticated: boolean;
  isNinVerified: boolean;
  isBvnVerified: boolean;
  isPhoneVerified: boolean;
  isAdmin: boolean;
  loginWithCredentials: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signup: (userData: { name: string; email: string; phone: string; password?: string; address?: UserAddress }) => Promise<{ success: boolean; error?: string; phoneVerified?: boolean; phone?: string; userId?: string }>;
  verifyPhoneOtp: (params: { phone: string; code: string }) => Promise<{ success: boolean; error?: string }>;
  changePhone: (phone: string) => Promise<{ success: boolean; error?: string }>;
  verifyPhoneChangeOtp: (params: { phone: string; code: string }) => Promise<{ success: boolean; error?: string }>;
  updateProfile: (updates: {
    name?: string;
    avatar?: string;
    email?: string;
    phone?: string;
    address?: UserAddress;
    dateOfBirth?: string;
    notificationsEnabled?: boolean;
    isNinVerified?: boolean;
    isBvnVerified?: boolean;
    role?: UserRole;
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

  // Sync push subscription with Supabase whenever authenticated user changes
  usePushSync(currentUser);

  const role: UserRole = currentUser?.role || "guest";
  const isAuthenticated = !!currentUser;
  const isNinVerified = currentUser?.isNinVerified || false;
  const isBvnVerified = currentUser?.isBvnVerified || false;
  const isPhoneVerified = currentUser?.phoneVerified || false;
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
                phoneVerified: profile.phone_verified ?? false,
                role: (profile.role === "admin" ? "admin" : profile.role === "verified_seller" ? "verified_seller" : profile.is_nin_verified ? "verified_user" : "user"),
                isNinVerified: profile.is_nin_verified ?? false,
                isBvnVerified: profile.is_bvn_verified ?? false,
                avatar: profile.avatar_url || null,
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
            phoneVerified: profile?.phone_verified ?? false,
            role: (profile?.role === "admin" ? "admin" : profile?.role === "verified_seller" ? "verified_seller" : profile?.is_nin_verified ? "verified_user" : "user"),
            isNinVerified: profile?.is_nin_verified ?? false,
            isBvnVerified: profile?.is_bvn_verified ?? false,
            avatar: profile?.avatar_url || null,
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

  const signup = async (userData: { name: string; email: string; phone: string; password?: string; address?: UserAddress }): Promise<{ success: boolean; error?: string; phoneVerified?: boolean; phone?: string; userId?: string }> => {
    const password = userData.password || "Password123!";
    const cleanEmail = userData.email ? userData.email.toLowerCase().trim() : "";

    try {
      // 1. Server-side registration (creates user, profile & wallet in Supabase; phone unverified)
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: userData.name,
          email: cleanEmail,
          phone: userData.phone,
          password,
        }),
      });

      const regData = await res.json();
      if (!res.ok || !regData.success) {
        return { success: false, error: regData.error || "Registration failed." };
      }

      const userId = regData.user.id;

      // 2. Dispatch phone verification OTP via WhatsApp (replaces email verification)
      const otpRes = await fetch("/api/auth/send-phone-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: userData.phone,
          name: userData.name,
        }),
      });

      const otpData = await otpRes.json();
      if (!otpRes.ok || !otpData.success) {
        // Registration succeeded but OTP dispatch failed; still allow retry of OTP step
        return {
          success: true,
          phoneVerified: false,
          phone: userData.phone,
          userId,
          error: otpData.error || "Account created. Failed to send verification code — you can resend it.",
        };
      }

      // Do NOT establish a live Supabase session yet; user must verify phone first.
      const newAccount: SeededAccount = {
        id: userId,
        email: cleanEmail,
        password,
        name: userData.name,
        phone: userData.phone,
        phoneVerified: false,
        role: "user",
        isNinVerified: false,
        isBvnVerified: false,
        avatar: userData.name?.charAt(0).toUpperCase() || "U",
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
      return {
        success: true,
        phoneVerified: false,
        phone: userData.phone,
        userId,
      };
    } catch (err: any) {
      console.error("Signup exception:", err);
      return { success: false, error: err?.message || "Registration failed. Please try again." };
    }
  };

  const verifyPhoneOtp = async (params: { phone: string; code: string }): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch("/api/auth/verify-phone-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: params.phone,
          code: params.code,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        return { success: false, error: data.error || "Invalid or expired verification code." };
      }

      // Mark the current local account as phone-verified
      if (currentUser) {
        setCurrentUser({ ...currentUser, phone: params.phone, phoneVerified: true } as SeededAccount);
      }

      // Establish live Supabase browser session now that phone is verified
      if (isSupabaseConfigured() && currentUser?.email) {
        try {
          const supabase = createClient();
          await supabase.auth.signInWithPassword({
            email: currentUser.email,
            password: currentUser.password,
          });
        } catch (signInErr) {
          console.warn("Auto-signin following phone verification non-fatal notice:", signInErr);
        }
      }

      return { success: true };
    } catch (err: any) {
      console.error("Verify phone OTP exception:", err);
      return { success: false, error: err?.message || "Verification failed. Please try again." };
    }
  };

  /**
   * Initiate a phone number change. Resets phone_verified to false and sends a
   * fresh WhatsApp OTP to the new number. The change only becomes verified after
   * verifyPhoneChangeOtp succeeds.
   */
  const changePhone = async (phone: string): Promise<{ success: boolean; error?: string; phone?: string }> => {
    if (!currentUser) return { success: false, error: "Not logged in" };

    const cleanPhone = phone.trim();
    if (!/^[0-9]{10,11}$/.test(cleanPhone.replace(/\s/g, ""))) {
      return { success: false, error: "Enter a valid Nigerian phone number (10–11 digits)." };
    }

    const formattedPhone = cleanPhone.startsWith("0")
      ? `+234${cleanPhone.slice(1)}`
      : cleanPhone.startsWith("+234")
        ? cleanPhone
        : `+234${cleanPhone}`;

    try {
      // Persist pending number + mark unverified in Supabase
      if (currentUser.id && isSupabaseConfigured()) {
        const supabase = createClient();
        const { error: dbErr } = await supabase
          .from("profiles")
          .update({
            phone_number: formattedPhone,
            phone_verified: false,
            pending_phone_number: formattedPhone,
            updated_at: new Date().toISOString(),
          })
          .eq("id", currentUser.id);

        if (dbErr) {
          console.error("Failed to persist pending phone change:", dbErr.message);
        }
      }

      // Send WhatsApp OTP to the new number
      const otpRes = await fetch("/api/auth/send-phone-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: formattedPhone,
          name: currentUser.name,
        }),
      });

      const otpData = await otpRes.json();
      if (!otpRes.ok || !otpData.success) {
        return {
          success: false,
          error: otpData.error || "Failed to send verification code to new number.",
        };
      }

      // Update local account (still unverified until OTP confirmed)
      setCurrentUser({ ...currentUser, phone: formattedPhone, phoneVerified: false } as SeededAccount);

      return { success: true, phone: formattedPhone };
    } catch (err: any) {
      console.error("changePhone exception:", err);
      return { success: false, error: err?.message || "Phone change failed." };
    }
  };

  const verifyPhoneChangeOtp = async (params: { phone: string; code: string }): Promise<{ success: boolean; error?: string }> => {
    if (!currentUser) return { success: false, error: "Not logged in" };

    try {
      const res = await fetch("/api/auth/verify-phone-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: params.phone,
          code: params.code,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        return { success: false, error: data.error || "Invalid or expired verification code." };
      }

      // Mark verified in Supabase profile
      if (currentUser.id && isSupabaseConfigured()) {
        const supabase = createClient();
        await supabase
          .from("profiles")
          .update({
            phone_verified: true,
            phone_verified_at: new Date().toISOString(),
            pending_phone_number: null,
            updated_at: new Date().toISOString(),
          })
          .eq("id", currentUser.id);
      }

      setCurrentUser({ ...currentUser, phone: params.phone, phoneVerified: true } as SeededAccount);
      return { success: true };
    } catch (err: any) {
      console.error("verifyPhoneChangeOtp exception:", err);
      return { success: false, error: err?.message || "Verification failed. Please try again." };
    }
  };

  const updateProfile = (updates: {
    name?: string;
    avatar?: string;
    email?: string;
    phone?: string;
    address?: UserAddress;
    dateOfBirth?: string;
    notificationsEnabled?: boolean;
    isNinVerified?: boolean;
    isBvnVerified?: boolean;
    role?: UserRole;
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
      dateOfBirth: updates.dateOfBirth !== undefined ? updates.dateOfBirth : currentUser.dateOfBirth,
      isNinVerified: updates.isNinVerified !== undefined ? updates.isNinVerified : currentUser.isNinVerified,
      isBvnVerified: updates.isBvnVerified !== undefined ? updates.isBvnVerified : currentUser.isBvnVerified,
      phoneVerified: updates.phone !== undefined ? false : currentUser.phoneVerified,
      role: (updates.role !== undefined ? updates.role : currentUser.role) as SeededAccount["role"],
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
        isBvnVerified,
        isPhoneVerified,
        isAdmin,
        loginWithCredentials,
        signup,
        verifyPhoneOtp,
        changePhone,
        verifyPhoneChangeOtp,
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
