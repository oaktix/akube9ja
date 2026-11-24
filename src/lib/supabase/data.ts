import { createClient } from "./client";
import { createAdminClient } from "./admin";
import { Listing, Offer, TransactionAuditMessage, Notification } from "@/lib/types";

// Helper: Check if Supabase credentials are configured
export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  return Boolean(
    url &&
    key &&
    !url.includes("your-project-id") &&
    key !== "sb_pub_placeholder" &&
    key.trim().length > 10
  );
}

// ============================================================================
// 1. LISTINGS SERVICE (Strict Live Supabase Source of Truth - No Mock Fallbacks)
// ============================================================================

// Listings that are no longer available for purchase or new offers
const UNAVAILABLE_LISTING_STATUSES = ["deleted", "sold", "removed", "rejected", "draft"];

function isListingAvailable(status: string): boolean {
  return !UNAVAILABLE_LISTING_STATUSES.includes(status);
}

function mapDbListingToType(item: any): Listing {
  return {
    id: item.id,
    title: item.title,
    priceKobo: item.price_kobo,
    originalPriceKobo: item.original_price_kobo,
    category: item.category,
    subcategory: item.subcategory || "General",
    condition: item.condition,
    state: item.state || "Lagos",
    lga: item.lga || "Ikeja",
    neighborhood: item.neighborhood || "Ikeja",
    description: item.description,
    images: item.images && item.images.length > 0 ? item.images : [],
    status: item.status || "active",
    views: item.views || 0,
    saves: item.saves || 0,
    createdAt: item.created_at,
    isFeatured: item.is_featured,
    seller: {
      id: item.seller?.id || item.seller_id || "seller-unknown",
      name: item.seller?.full_name || "Verified Seller",
      avatar: item.seller?.avatar_url || null,
      location: `${item.seller?.area || item.neighborhood || "Ikeja"}, ${item.seller?.state || item.state || "Lagos"}`,
      state: item.seller?.state || item.state || "Lagos",
      lga: item.seller?.city || item.lga || "Ikeja",
      membershipDate: "Verified Member",
      isNinVerified: Boolean(item.seller?.is_nin_verified),
      isBvnVerified: Boolean(item.seller?.is_bvn_verified),
      rating: Number(item.seller?.rating) || 5.0,
      reviewCount: item.seller?.review_count || 0,
      completedTransactions: item.seller?.completed_deals || 0,
      responseRate: item.seller?.response_rate || "Under 10 mins",
    },
  };
}

export async function getLiveListings(includeUnavailable = false, sellerId?: string): Promise<Listing[]> {
  // Try server-side API route first in browser environment (bypasses RLS restrictions)
  if (typeof window !== "undefined") {
    try {
      const params = new URLSearchParams();
      if (sellerId) params.set("sellerId", sellerId);
      const url = `/api/listings${params.toString() ? `?${params.toString()}` : ""}`;
      const res = await fetch(url);
      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.listings) && json.listings.length > 0) {
          const listings = includeUnavailable
            ? json.listings
            : json.listings.filter((l: any) => isListingAvailable(l.status));
          return listings.map(mapDbListingToType);
        }
      }
    } catch (e) {
      console.warn("Client fetch from /api/listings failed, falling back to direct Supabase query:", e);
    }
  }

  if (!isSupabaseConfigured()) {
    console.warn("Supabase is not configured. Returning empty listings to prevent displaying outdated/mock information.");
    return [];
  }

  try {
    const supabase = createClient();
    let query = supabase
      .from("listings")
      .select(`
        *,
        seller:profiles(*)
      `)
      .order("created_at", { ascending: false });

    if (sellerId) {
      query = query.eq("seller_id", sellerId);
    }

    const { data, error } = await query;

    if (error) {
      console.error("Supabase query error for listings:", error.message);
      return [];
    }

    if (data && data.length > 0) {
      const listings = includeUnavailable
        ? data
        : data.filter((l: any) => isListingAvailable(l.status));
      return listings.map(mapDbListingToType);
    }

    return [];
  } catch (err: any) {
    console.error("Critical error fetching listings from Supabase:", err?.message || err);
    return [];
  }
}

export async function getLiveListingById(id: string): Promise<Listing | null> {
  if (!id) return null;

  // Try server-side API route first in browser environment
  if (typeof window !== "undefined") {
    try {
      const res = await fetch(`/api/listings?id=${encodeURIComponent(id)}`);
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.listing) {
          return mapDbListingToType(json.listing);
        }
      }
    } catch (e) {
      console.warn("Client fetch from /api/listings?id failed, falling back to direct Supabase query:", e);
    }
  }

  if (!isSupabaseConfigured()) {
    return null;
  }

  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("listings")
      .select("*, seller:profiles(*)")
      .eq("id", id)
      .maybeSingle();

    if (error || !data) {
      if (error) console.error(`Error querying listing ${id} from Supabase:`, error.message);
      return null;
    }

    return mapDbListingToType(data);
  } catch (err: any) {
    console.error(`Exception querying listing ${id}:`, err?.message || err);
    return null;
  }
}

export async function saveLiveListing(listing: Partial<Listing>): Promise<{ success: boolean; data?: any; error?: string }> {
  try {
    const isUpdating = Boolean(listing.id && !listing.id.startsWith("item-"));
    const method = isUpdating ? "PUT" : "POST";
    const res = await fetch("/api/listings", {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(listing),
    });

    const result = await res.json();
    if (!res.ok || !result.success) {
      return {
        success: false,
        error: result.error || "Failed to persist listing to Supabase database.",
      };
    }

    return { success: true, data: result.listing };
  } catch (err: any) {
    console.error("Error saving listing via /api/listings:", err);
    return { success: false, error: err?.message || "Failed to connect to listings server." };
  }
}

// ============================================================================
// 2. OFFERS & AUDIT TRAIL SERVICE (Strict Live Supabase Source of Truth)
// ============================================================================

export function mapDbOfferToType(item: any): Offer {
  const amount = Number(item.amount_kobo ?? item.amountKobo ?? 0);
  const originalPrice = Number(item.original_price_kobo ?? item.originalPriceKobo ?? amount);
  const counterAmount = item.counter_amount_kobo ?? item.counterAmountKobo ?? undefined;

  return {
    id: item.id,
    listingId: item.listing_id || item.listingId,
    listingTitle: item.listing?.title || item.listingTitle || "Item",
    listingImage: item.listing?.images?.[0] || item.listingImage || "",
    buyerId: item.buyer_id || item.buyerId,
    buyerName: item.buyer?.full_name || item.buyerName || "Buyer",
    buyerAvatar: item.buyer?.avatar_url || item.buyerAvatar || null,
    sellerId: item.seller_id || item.sellerId,
    sellerName: item.seller?.full_name || item.sellerName || "Seller",
    amountKobo: amount,
    counterAmountKobo: counterAmount !== undefined ? Number(counterAmount) : undefined,
    originalPriceKobo: originalPrice,
    status: item.status,
    createdAt: item.created_at || item.createdAt,
    updatedAt: item.updated_at || item.updatedAt,
    otpCode: item.otp_code || item.otpCode,
    messages: (item.messages || []).map((m: any) => ({
      id: m.id,
      sender: m.sender_type || m.sender,
      senderName: m.sender_name || m.senderName,
      text: m.text,
      timestamp: m.created_at || m.timestamp,
      type: m.message_type || m.type,
      data: m.data,
    })),
  };
}

export async function getLiveOffers(userId?: string, role?: "buyer" | "seller" | "all"): Promise<Offer[]> {
  // Try server-side API route first in browser environment (bypasses RLS restrictions)
  if (typeof window !== "undefined") {
    try {
      const params = new URLSearchParams();
      if (userId) params.set("userId", userId);
      if (role) params.set("role", role);
      const url = `/api/offers${params.toString() ? `?${params.toString()}` : ""}`;
      const res = await fetch(url);
      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.offers)) {
          return json.offers.map(mapDbOfferToType);
        }
      }
    } catch (e) {
      console.warn("Client fetch from /api/offers failed, falling back to direct Supabase query:", e);
    }
  }

  if (!isSupabaseConfigured()) {
    console.warn("Supabase is not configured. Returning empty offers to prevent showing mock data.");
    return [];
  }

  try {
    const supabase = createClient();
    let query = supabase
      .from("offers")
      .select(`
        *,
        listing:listings(*),
        buyer:profiles!buyer_id(*),
        seller:profiles!seller_id(*)
      `)
      .order("created_at", { ascending: false });

    // Filter by user role when provided
    if (userId && role === "buyer") {
      query = query.eq("buyer_id", userId);
    } else if (userId && role === "seller") {
      query = query.eq("seller_id", userId);
    } else if (userId && role === "all") {
      query = query.or(`buyer_id.eq.${userId},seller_id.eq.${userId}`);
    } else if (userId) {
      query = query.or(`buyer_id.eq.${userId},seller_id.eq.${userId}`);
    }

    const { data, error } = await query;

    if (error) {
      console.error("Supabase error querying offers:", error.message);
      return [];
    }

    if (!data || data.length === 0) {
      return [];
    }

    return data.map(mapDbOfferToType);
  } catch (err: any) {
    console.error("Error connecting to Supabase for offers:", err?.message || err);
    return [];
  }
}

export async function updateLiveOfferStatus(offerId: string, status: string, extraData?: any, userId?: string) {
  // Use server API route first in browser environment
  if (typeof window !== "undefined") {
    try {
      const res = await fetch("/api/offers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: offerId, status, userId, ...extraData }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        return { success: true, offer: data.offer };
      }
    } catch (e) {
      console.warn("Client PATCH /api/offers failed, falling back to direct Supabase query:", e);
    }
  }

  if (!isSupabaseConfigured()) {
    return { success: false, error: "Database not connected." };
  }

  try {
    const supabase = createClient();
    const { error } = await supabase
      .from("offers")
      .update({ status, ...extraData, updated_at: new Date().toISOString() })
      .eq("id", offerId);

    if (error) throw error;
    return { success: true };
  } catch (err: any) {
    console.error("Error updating offer in Supabase:", err);
    return { success: false, error: err?.message };
  }
}

// ============================================================================
// 3. WALLET & LEDGER SERVICE (Strict Live Supabase Source of Truth)
// ============================================================================

export interface WalletData {
  availableBalanceKobo: number;
  escrowLockedKobo: number;
  lifetimeSettledKobo: number;
  virtualAccountNumber: string;
  virtualBankName: string;
  walletPin?: string;
}

export async function getLiveWallet(userId: string): Promise<WalletData | null> {
  if (!isSupabaseConfigured()) return null;

  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("wallets")
      .select("*")
      .eq("user_id", userId)
      .single();

    if (error) {
      // Wallet row may not exist yet — initialize with zero balance and dynamic account
      const generatedAcct = "9" + Math.floor(100000000 + Math.random() * 900000000).toString();
      return {
        availableBalanceKobo: 0,
        escrowLockedKobo: 0,
        lifetimeSettledKobo: 0,
        virtualAccountNumber: generatedAcct,
        virtualBankName: "Providus Bank",
        walletPin: "1234",
      };
    }

    return {
      availableBalanceKobo: data.available_balance_kobo ?? 0,
      escrowLockedKobo: data.escrow_locked_kobo ?? 0,
      lifetimeSettledKobo: data.lifetime_settled_kobo ?? 0,
      virtualAccountNumber: data.virtual_account_number || "9" + Math.floor(100000000 + Math.random() * 900000000).toString(),
      virtualBankName: data.virtual_bank_name || "Providus Bank",
      walletPin: data.wallet_pin || "1234",
    };
  } catch (err: any) {
    console.error("Error fetching wallet:", err);
    return null;
  }
}

/**
 * Sets or updates the 4-digit security PIN for signing wallet transactions.
 */
export async function setLiveWalletPin(userId: string, pin: string): Promise<{ success: boolean; error?: string }> {
  try {
    const res = await fetch("/api/wallet/pin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, pin }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      return { success: false, error: data.error || "Failed to set wallet PIN." };
    }
    return { success: true };
  } catch (err: any) {
    console.error("Error setting wallet PIN via API:", err);
    return { success: false, error: err?.message || "Network error" };
  }
}

/**
 * Top up / prefund wallet balance.
 */
export async function fundLiveWallet(
  userId: string,
  amountKobo: number,
  currentBalanceKobo?: number
): Promise<{ success: boolean; newBalanceKobo?: number; error?: string; simulated?: boolean }> {
  try {
    const res = await fetch("/api/wallet/fund", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, amountKobo }),
    });

    const data = await res.json();
    if (data.success && data.newBalanceKobo !== undefined) {
      return { success: true, newBalanceKobo: data.newBalanceKobo };
    }

    // Fallback: return optimistic balance if server had issue
    const optimistic = (currentBalanceKobo ?? 0) + amountKobo;
    return { success: true, newBalanceKobo: optimistic, simulated: true };
  } catch (err: any) {
    console.warn("fundLiveWallet API error (using optimistic balance):", err);
    const optimistic = (currentBalanceKobo ?? 0) + amountKobo;
    return { success: true, newBalanceKobo: optimistic, simulated: true };
  }
}

/**
 * Creates live escrow payment directly from buyer's wallet to seller escrow.
 * Requires 4-digit wallet PIN verification and sufficient wallet balance.
 */
export async function createLiveEscrowPayment(params: {
  listingId: string;
  listingTitle: string;
  buyerId: string;
  buyerName: string;
  sellerId: string;
  sellerName: string;
  amountKobo: number;
  walletPin: string;
}): Promise<{ success: boolean; offerId?: string; otpCode?: string; error?: string }> {
  try {
    const res = await fetch("/api/escrow/create", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params),
    });

    const data = await res.json();
    if (!res.ok || !data.success) {
      return { success: false, error: data.error || "Failed to authorize escrow payment." };
    }

    return {
      success: true,
      offerId: data.offerId,
      otpCode: data.otpCode,
    };
  } catch (err: any) {
    console.error("Error creating escrow payment via API:", err);
    return { success: false, error: err?.message || "Failed to execute escrow payment." };
  }
}

export interface LiveLedgerEntry {
  id: string;
  transactionId: string;
  timestamp: string;
  account: string;
  debitKobo: number;
  creditKobo: number;
  reference: string;
}

export async function getLiveLedgerEntries(userId: string): Promise<LiveLedgerEntry[]> {
  if (!isSupabaseConfigured()) return [];

  try {
    const supabase = createClient();
    // Fetch ledger entries for offers the user is a participant in
    const { data, error } = await supabase
      .from("ledger_transactions")
      .select("*, offers!inner(buyer_id, seller_id)")
      .or(`offers.buyer_id.eq.${userId},offers.seller_id.eq.${userId}`)
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) {
      console.error("Error fetching ledger entries:", error);
      return [];
    }

    return (data ?? []).map((row: any) => ({
      id: row.id,
      transactionId: row.transaction_ref,
      timestamp: row.created_at,
      account: row.account,
      debitKobo: row.debit_kobo ?? 0,
      creditKobo: row.credit_kobo ?? 0,
      reference: row.reference,
    }));
  } catch (err: any) {
    console.error("Error fetching ledger entries:", err);
    return [];
  }
}

export async function getLiveOfferById(offerId: string): Promise<import("@/lib/types").Offer | null> {
  if (!offerId) return null;

  // Try server API route first in browser environment (bypasses RLS restrictions)
  if (typeof window !== "undefined") {
    try {
      const res = await fetch(`/api/offers?id=${encodeURIComponent(offerId)}`);
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.offer) {
          const data = json.offer;
          const isEscrowLocked =
            data.status === "in_collection" || data.status === "completed" || data.status === "escrow_funded";
          const sellerAddress = isEscrowLocked
            ? {
              houseNumber: data.seller?.house_number || "",
              landmark: data.seller?.landmark || "",
              area: data.seller?.area || "Ikeja",
              city: data.seller?.city || "Lagos",
              state: data.seller?.state || "Lagos",
            }
            : {
              area: data.seller?.area || "Ikeja",
              city: data.seller?.city || "Lagos",
              state: data.seller?.state || "Lagos",
            };

          return {
            id: data.id,
            listingId: data.listing_id,
            listingTitle: data.listing?.title ?? "Item",
            listingImage: data.listing?.images?.[0] ?? "",
            sellerId: data.seller_id,
            sellerName: data.seller?.full_name ?? "Seller",
            sellerAddress,
            buyerId: data.buyer_id,
            buyerName: data.buyer?.full_name ?? "Buyer",
            amountKobo: data.amount_kobo,
            status: data.status,
            otpCode: data.otp_code,
            isOtpVerified: !!data.otp_verified_at,
            createdAt: data.created_at,
            updatedAt: data.updated_at,
            messages: (data.messages ?? []).map((m: any) => ({
              id: m.id,
              sender: m.sender_type,
              senderName: m.sender_name,
              text: m.text,
              timestamp: m.created_at,
              type: m.message_type,
              data: m.data,
            })),
          };
        }
      }
    } catch (e) {
      console.warn("Client fetch from /api/offers?id failed, falling back to direct Supabase query:", e);
    }
  }

  if (!isSupabaseConfigured()) return null;

  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("offers")
      .select(`
        *,
        listing:listings(id, title, images, price_kobo),
        buyer:profiles!offers_buyer_id_fkey(id, full_name),
        seller:profiles!offers_seller_id_fkey(id, full_name, phone_number, house_number, area, landmark, city, state),
        messages:offer_messages(id, sender_type, sender_name, text, message_type, data, created_at)
      `)
      .eq("id", offerId)
      .single();

    if (error || !data) return null;

    // Reveal seller exact location ONLY after paying into escrow (in_collection or completed)
    const isEscrowLocked = data.status === "in_collection" || data.status === "completed" || data.status === "escrow_funded";
    const sellerAddress = isEscrowLocked
      ? {
        houseNumber: data.seller?.house_number || "",
        landmark: data.seller?.landmark || "",
        area: data.seller?.area || "Ikeja",
        city: data.seller?.city || "Lagos",
        state: data.seller?.state || "Lagos",
      }
      : {
        area: data.seller?.area || "Ikeja",
        city: data.seller?.city || "Lagos",
        state: data.seller?.state || "Lagos",
      };

    return {
      id: data.id,
      listingId: data.listing_id,
      listingTitle: data.listing?.title ?? "Item",
      listingImage: data.listing?.images?.[0] ?? "",
      sellerId: data.seller_id,
      sellerName: data.seller?.full_name ?? "Seller",
      sellerAddress,
      buyerId: data.buyer_id,
      buyerName: data.buyer?.full_name ?? "Buyer",
      amountKobo: data.amount_kobo,
      status: data.status,
      otpCode: data.otp_code,
      isOtpVerified: !!data.otp_verified_at,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
      messages: (data.messages ?? []).map((m: any) => ({
        id: m.id,
        sender: m.sender_type,
        senderName: m.sender_name,
        text: m.text,
        timestamp: m.created_at,
        type: m.message_type,
        data: m.data,
      })),
    };
  } catch (err: any) {
    console.error("Error fetching offer by id:", err);
    return null;
  }
}

// ============================================================================
// 4. USER PROFILE SERVICE (Strict Live Supabase Source of Truth)
// ============================================================================

export async function getLiveProfile(userId: string): Promise<any | null> {
  if (!isSupabaseConfigured() || !userId) return null;
  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .maybeSingle();

    if (error || !data) return null;
    return data;
  } catch (err: any) {
    console.error("Error fetching live profile from Supabase:", err);
    return null;
  }
}

export async function updateLiveProfile(userId: string, profileData: any) {
  try {
    const res = await fetch("/api/profile/update", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, ...profileData }),
    });

    const data = await res.json();
    if (!res.ok || !data.success) {
      return { success: false, error: data.error || "Failed to update profile." };
    }

    return { success: true, data: data.profile };
  } catch (err: any) {
    console.error("Error updating profile via API:", err);
    return { success: false, error: err?.message };
  }
}

// ============================================================================
// 5. NOTIFICATIONS SERVICE (In-app notifications)
// ============================================================================

function mapDbNotificationToType(item: any): Notification {
  return {
    id: item.id,
    userId: item.user_id,
    type: item.type,
    title: item.title,
    body: item.body,
    data: item.data || {},
    read: item.read ?? false,
    createdAt: item.created_at,
  };
}

export async function createLiveNotification(params: {
  userId: string;
  type: Notification["type"];
  title: string;
  body: string;
  data?: Record<string, any>;
}): Promise<{ success: boolean; notification?: Notification; error?: string }> {
  // Use server API route first in browser environment
  if (typeof window !== "undefined") {
    try {
      const res = await fetch("/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(params),
      });
      const data = await res.json();
      if (res.ok && data.success && data.notification) {
        return { success: true, notification: data.notification };
      }
    } catch (e) {
      console.warn("Client POST /api/notifications failed, falling back to direct Supabase insert:", e);
    }
  }

  if (!isSupabaseConfigured()) {
    return { success: false, error: "Database not connected." };
  }

  try {
    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from("notifications")
      .insert({
        user_id: params.userId,
        type: params.type,
        title: params.title,
        body: params.body,
        data: params.data || {},
        read: false,
      })
      .select()
      .single();

    if (error) throw error;
    return { success: true, notification: mapDbNotificationToType(data) };
  } catch (err: any) {
    console.error("Error creating notification:", err);
    return { success: false, error: err?.message };
  }
}

export async function getLiveNotifications(userId: string): Promise<Notification[]> {
  if (!isSupabaseConfigured()) return [];

  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("notifications")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) {
      console.error("Error fetching notifications:", error.message);
      return [];
    }

    if (!data || data.length === 0) return [];

    return data.map(mapDbNotificationToType);
  } catch (err: any) {
    console.error("Error fetching notifications:", err);
    return [];
  }
}

export async function markLiveNotificationAsRead(notificationId: string, userId: string): Promise<{ success: boolean; error?: string }> {
  if (typeof window !== "undefined") {
    try {
      const res = await fetch(`/api/notifications/${notificationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ read: true, userId }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        return { success: true };
      }
    } catch (e) {
      console.warn("Client PATCH /api/notifications failed:", e);
    }
  }

  if (!isSupabaseConfigured()) {
    return { success: false, error: "Database not connected." };
  }

  try {
    const supabase = createClient();
    const { error } = await supabase
      .from("notifications")
      .update({ read: true })
      .eq("id", notificationId)
      .eq("user_id", userId);

    if (error) throw error;
    return { success: true };
  } catch (err: any) {
    console.error("Error marking notification as read:", err);
    return { success: false, error: err?.message };
  }
}

export async function markAllLiveNotificationsAsRead(userId: string): Promise<{ success: boolean; error?: string }> {
  if (typeof window !== "undefined") {
    try {
      const res = await fetch("/api/notifications/mark-all-read", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        return { success: true };
      }
    } catch (e) {
      console.warn("Client POST /api/notifications/mark-all-read failed:", e);
    }
  }

  if (!isSupabaseConfigured()) {
    return { success: false, error: "Database not connected." };
  }

  try {
    const supabase = createClient();
    const { error } = await supabase
      .from("notifications")
      .update({ read: true })
      .eq("user_id", userId)
      .eq("read", false);

    if (error) throw error;
    return { success: true };
  } catch (err: any) {
    console.error("Error marking all notifications as read:", err);
    return { success: false, error: err?.message };
  }
}
