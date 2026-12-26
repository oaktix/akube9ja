"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { usePathname, useRouter } from "next/navigation";
import { UserAccount, UserAddress } from "@/lib/users";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/data";
import { usePushSync } from "@/hooks/usePushSync";
import { formatPhoneToE164, isNigerianMobile } from "@/lib/phone";

export type UserRole = "guest" | "user" | "verified_user" | "verified_seller" | "admin";

type Result = { success: boolean; error?: string };

/** Display-only changes to the cached user. Persist with updateLiveProfile first. */
type ProfileUpdates = Partial<
  Pick<UserAccount, "name" | "avatar" | "address" | "dateOfBirth" | "notifications">
>;

export interface AuthContextType {
  user: UserAccount | null;
  role: UserRole;
  isAuthenticated: boolean;
  isNinVerified: boolean;
  isBvnVerified: boolean;
  isPhoneVerified: boolean;
  isAdmin: boolean;
  isProfileSynced: boolean;
  refreshProfile: () => Promise<UserAccount | null>;
  loginWithCredentials: (email: string, password: string) => Promise<Result & { user?: UserAccount }>;
  signup: (userData: { name: string; email: string; phone: string; password: string }) => Promise<Result>;
  verifyPhoneOtp: (params: { phone: string; code: string }) => Promise<Result>;
  /** Sends a code to a new number. The old number stays until the code is confirmed. */
  changePhone: (phone: string) => Promise<Result & { phone?: string }>;
  updateProfile: (updates: ProfileUpdates) => void;
  deleteAccount: () => Promise<Result>;
  logout: () => Promise<void>;
  /** Signs out without leaving the page. */
  endSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);
const STORAGE_KEY = "akube9ja_user";

function mapProfileToAccount(profile: Record<string, any>): UserAccount {
  const isNin = profile.is_nin_verified === true;
  return {
    id: profile.id,
    email: profile.email || "",
    name: profile.full_name || "Member",
    phone: profile.phone_number || "",
    phoneVerified: profile.phone_verified === true,
    role:
      profile.role === "admin"
        ? "admin"
        : profile.role === "seller"
          ? "verified_seller"
          : isNin
            ? "verified_user"
            : "user",
    isNinVerified: isNin,
    isBvnVerified: profile.is_bvn_verified === true,
    dateOfBirth: profile.date_of_birth || undefined,
    avatar: profile.avatar_url || "",
    address: {
      houseNumber: profile.house_number || "",
      landmark: profile.landmark || "",
      area: profile.area || "Ikeja",
      city: profile.city || "Lagos",
      state: profile.state || "Lagos",
    },
    notifications: {
      push: profile.notify_push !== false,
      whatsapp: profile.notify_whatsapp !== false,
      email: profile.notify_email !== false,
    },
    createdAt: profile.created_at || new Date().toISOString(),
  };
}

async function postJson(url: string, body: unknown): Promise<Result & Record<string, any>> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    return res.ok && data.success
      ? data
      : { success: false, error: data.error || "Something went wrong. Please try again." };
  } catch {
    return { success: false, error: "Network error. Please check your connection and try again." };
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  // Cached for a fast first paint only. The server decides who the user really is.
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(() => {
    if (typeof window === "undefined") return null;
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (!saved?.id) return null;
      delete saved.password; // Older versions stored this
      return saved;
    } catch {
      return null;
    }
  });
  const [isProfileSynced, setIsProfileSynced] = useState(false);

  useEffect(() => {
    if (currentUser) localStorage.setItem(STORAGE_KEY, JSON.stringify(currentUser));
    else localStorage.removeItem(STORAGE_KEY);
  }, [currentUser]);

  const refreshProfile = useCallback(async (): Promise<UserAccount | null> => {
    try {
      const res = await fetch("/api/profile/update", { cache: "no-store" });
      if (res.status === 401) {
        setCurrentUser(null);
        return null;
      }
      const data = await res.json();
      if (!res.ok || !data.success) return null;
      const account = mapProfileToAccount(data.profile);
      setCurrentUser(account);
      return account;
    } catch (err) {
      console.warn("Failed to sync profile:", err);
      return null;
    } finally {
      setIsProfileSynced(true);
    }
  }, []);

  // Sync on load, and drop the cached user if the session ends in any tab
  useEffect(() => {
    refreshProfile();
    if (!isSupabaseConfigured()) return;
    const { data } = createClient().auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") setCurrentUser(null);
    });
    return () => data.subscription.unsubscribe();
  }, [refreshProfile]);

  usePushSync(currentUser);

  const loginWithCredentials: AuthContextType["loginWithCredentials"] = async (email, password) => {
    const { error } = await createClient().auth.signInWithPassword({
      email: email.toLowerCase().trim(),
      password,
    });
    if (error) {
      return {
        success: false,
        error:
          error.code === "invalid_credentials"
            ? "Invalid email or password. Please check your credentials."
            : error.message,
      };
    }
    const account = await refreshProfile();
    if (!account) return { success: false, error: "Signed in, but your profile could not be loaded. Please try again." };
    return { success: true, user: account };
  };

  const signup: AuthContextType["signup"] = async (userData) => {
    const registered = await postJson("/api/auth/register", userData);
    if (!registered.success) return registered;

    // Sign in now, so phone and identity checks are tied to this account
    const login = await loginWithCredentials(userData.email, userData.password);
    return login.success
      ? { success: true }
      : { success: false, error: "Your account was created. Please sign in to continue." };
  };

  const verifyPhoneOtp: AuthContextType["verifyPhoneOtp"] = async ({ phone, code }) => {
    const result = await postJson("/api/auth/verify-phone-otp", { phone, code });
    if (result.success) await refreshProfile();
    return result;
  };

  const changePhone: AuthContextType["changePhone"] = async (phone) => {
    const formatted = formatPhoneToE164(phone);
    if (!formatted || !isNigerianMobile(phone)) {
      return { success: false, error: "Enter a valid Nigerian mobile number (e.g. 08012345678)." };
    }
    const result = await postJson("/api/auth/send-phone-otp", { phone: formatted });
    return result.success ? { success: true, phone: formatted } : result;
  };

  const updateProfile = (updates: ProfileUpdates) =>
    setCurrentUser((prev) => (prev ? { ...prev, ...updates } : prev));

  const endSession = async () => {
    await createClient().auth.signOut({ scope: "local" }).catch(() => undefined);
    setCurrentUser(null);
  };

  const logout = async () => {
    const loginPath = currentUser?.role === "admin" ? "/admin/login" : "/login";
    await endSession();
    router.push(loginPath);
  };

  const deleteAccount = async () => {
    const result = await postJson("/api/auth/delete-account", {});
    if (result.success) {
      await endSession();
      router.push("/");
    }
    return result;
  };

  // An admin account has no member identity, so outside /admin it counts as signed out
  const user = currentUser?.role === "admin" && !pathname?.startsWith("/admin") ? null : currentUser;

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user?.role || "guest",
        isAuthenticated: !!user,
        isNinVerified: user?.isNinVerified || false,
        isBvnVerified: user?.isBvnVerified || false,
        isPhoneVerified: user?.phoneVerified || false,
        isAdmin: user?.role === "admin",
        isProfileSynced,
        refreshProfile,
        loginWithCredentials,
        signup,
        verifyPhoneOtp,
        changePhone,
        updateProfile,
        deleteAccount,
        logout,
        endSession,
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
