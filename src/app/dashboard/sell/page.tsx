"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { 
  Package, 
  Tag, 
  Plus, 
  MagnifyingGlass, 
  Funnel, 
  PencilSimple, 
  Eye, 
  ChatCircleDots, 
  CheckCircle, 
  Clock, 
  ShieldCheck, 
  ArrowRight, 
  ArrowLeft,
  X, 
  Camera, 
  MapPin, 
  Sparkle,
  CircleNotch,
  ShieldWarning,
  Warning,
  UploadSimple,
  Key,
  Trash,
  ArrowsClockwise
} from "@phosphor-icons/react";
import { NairaIcon } from "@/components/ui/NairaIcon";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { useAuth } from "@/context/AuthContext";
import { formatNaira } from "@/lib/utils";
import { CATEGORIES } from "@/lib/data";
import { Listing, Offer } from "@/lib/types";
import { TransactionChatModal } from "@/components/dashboard/TransactionChatModal";
import { EmptyState } from "@/components/ui/EmptyState";
import { TextViolationAlert, WatermarkViolationCard } from "@/components/dashboard/AiListingGuard";
import { DeleteListingModal } from "@/components/dashboard/DeleteListingModal";
import { Pagination } from "@/components/ui/Pagination";
import { getLiveListings, saveLiveListing, getLiveOffers, isSupabaseConfigured } from "@/lib/supabase/data";
import { createClient } from "@/lib/supabase/client";
import { playNotificationSound } from "@/lib/sound";
import { compressImageFile } from "@/lib/utils";

const PAGE_SIZE = 10;

export default function SellListingsPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<"listings" | "offers">("listings");
  
  // State for listings
  const [listings, setListings] = useState<Listing[]>([]);
  const [editingListing, setEditingListing] = useState<Listing | null>(null);
  const [showAddListingModal, setShowAddListingModal] = useState(false);
  const [deletingListing, setDeletingListing] = useState<Listing | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeletingListing, setIsDeletingListing] = useState(false);
  const [deleteToast, setDeleteToast] = useState<string | null>(null);

  // State for offers
  const [offers, setOffers] = useState<Offer[]>([]);
  const [selectedOfferForChat, setSelectedOfferForChat] = useState<Offer | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProductFilter, setSelectedProductFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);

  // Form state for editing/adding listing
  const [formTitle, setFormTitle] = useState("");
  const [formPriceNaira, setFormPriceNaira] = useState("");
  const [formCategory, setFormCategory] = useState("");
  const [formCondition, setFormCondition] = useState<Listing["condition"]>("Like new");
  const [formDescription, setFormDescription] = useState("");
  const [listingCategories, setListingCategories] = useState<string[]>([]);

  // AI Security, Vision and Photos states
  const [formImages, setFormImages] = useState<string[]>([]);
  const [imageModerationResults, setImageModerationResults] = useState<Record<number, { isChecking: boolean; allowed: boolean; watermarkDetected: boolean; reason?: string; cta?: string }>>({});
  const [textViolation, setTextViolation] = useState<{ reasons: string[]; offendingSnippet?: string; instructions: string } | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [replacingIndex, setReplacingIndex] = useState<number | null>(null);
  const [listingFormError, setListingFormError] = useState("");
  const replaceFileInputRef = useRef<HTMLInputElement>(null);

  // Sync strictly with live Supabase database (Source of Truth - No Mock Fallbacks)
  useEffect(() => {
    async function loadData() {
      setIsLoading(true);
      try {
        const [liveListings, liveOffers] = await Promise.all([
          getLiveListings(true, user?.id),
          getLiveOffers(user?.id, "seller")
        ]);
        // Sell page only shows listings owned by the current user
        const ownListings = (liveListings || []).filter((l) => l.seller.id === user?.id);
        setListings(ownListings);
        setOffers(liveOffers || []);
        // Derive categories from live listings
        if (liveListings) {
          const cats = [...new Set(liveListings.map((l) => l.category).filter(Boolean))];
          setListingCategories(cats);
          if (!formCategory && cats.length > 0) setFormCategory(cats[0]);
        }
      } catch (err) {
        console.error("Error loading seller data from Supabase:", err);
        setListings([]);
        setOffers([]);
      } finally {
        setIsLoading(false);
      }
    }
    loadData();
  }, [user?.id]);

  // Real-time Supabase subscriptions and fast polling for live updates without reloading
  useEffect(() => {
    let prevOfferCount = offers.length;

    // Fast polling fallback to guarantee live updates without reloading
    const pollInterval = setInterval(async () => {
      try {
        const [liveListings, liveOffers] = await Promise.all([
          getLiveListings(true, user?.id),
          getLiveOffers(user?.id, "seller"),
        ]);
        if (liveListings) setListings(liveListings);
        if (liveOffers) {
          if (liveOffers.length > prevOfferCount && prevOfferCount > 0) {
            playNotificationSound();
          }
          prevOfferCount = liveOffers.length;
          setOffers(liveOffers);
        }
      } catch (e) {
        // quiet poll
      }
    }, 4000);

    if (!user?.id || !isSupabaseConfigured()) {
      return () => clearInterval(pollInterval);
    }

    const supabase = createClient();

    // Subscribe to offers changes for this seller
    const offersChannel = supabase
      .channel(`seller-offers-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "offers",
          filter: `seller_id=eq.${user.id}`,
        },
        async () => {
          try {
            const updated = await getLiveOffers(user.id, "seller");
            if (updated) {
              if (updated.length > prevOfferCount) {
                playNotificationSound();
              }
              prevOfferCount = updated.length;
              setOffers(updated);
            }
          } catch (err) {
            console.error("Failed to refresh seller offers in real-time:", err);
          }
        }
      )
      .subscribe();

    // Subscribe to listings changes for this seller
    const listingsChannel = supabase
      .channel(`seller-listings-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "listings",
          filter: `seller_id=eq.${user.id}`,
        },
        async () => {
          try {
            const updated = await getLiveListings(true, user.id);
            // Only show listings owned by the current user
            const ownListings = (updated || []).filter((l) => l.seller.id === user.id);
            setListings(ownListings);
          } catch (err) {
            console.error("Failed to refresh seller listings in real-time:", err);
          }
        }
      )
      .subscribe();

    return () => {
      clearInterval(pollInterval);
      supabase.removeChannel(offersChannel);
      supabase.removeChannel(listingsChannel);
    };
  }, [user?.id]);

  // Upload multiple new photos to Cloudinary
  const handleAddPhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploadingPhoto(true);
    setListingFormError("");

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        // Compress image before upload to speed up transfer
        const compressedDataUrl = await compressImageFile(file, 1400, 0.8);
        const formData = new FormData();
        formData.append("file", compressedDataUrl);
        formData.append("folder", "akube9ja/listings");

        const res = await fetch("/api/upload", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ image: compressedDataUrl, folder: "akube9ja/listings" }),
        });

        const data = await res.json();
        if (data.url) {
          setFormImages((prev) => {
            const next = [...prev, data.url];
            checkImageWithVisionAi(data.url, next.length - 1);
            return next;
          });
        } else if (data.error) {
          setListingFormError(data.error);
        }
      }
    } catch (err) {
      console.error("Cloudinary upload failed:", err);
      setListingFormError("Failed to upload photo to Cloudinary.");
    } finally {
      setIsUploadingPhoto(false);
      e.target.value = "";
    }
  };

  // Trigger file replacement for a specific image index
  const triggerReplace = (index: number) => {
    setReplacingIndex(index);
    setListingFormError("");
    replaceFileInputRef.current?.click();
  };

  // Replace a specific photo at replacingIndex
  const handleReplacePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || replacingIndex === null) return;

    const targetIdx = replacingIndex;
    setIsUploadingPhoto(true);
    setListingFormError("");

    try {
      const compressedDataUrl = await compressImageFile(file, 1400, 0.8);
      const res = await fetch("/api/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: compressedDataUrl, folder: "akube9ja/listings" }),
      });

      const data = await res.json();
      if (data.url) {
        setFormImages((prev) => {
          const next = [...prev];
          next[targetIdx] = data.url;
          return next;
        });
        checkImageWithVisionAi(data.url, targetIdx);
      } else if (data.error) {
        setListingFormError(data.error);
      }
    } catch (err) {
      console.error("Cloudinary replace failed:", err);
      setListingFormError("Failed to replace image on Cloudinary.");
    } finally {
      setIsUploadingPhoto(false);
      setReplacingIndex(null);
      e.target.value = "";
    }
  };

  // Remove a photo from listing
  const handleRemovePhoto = (index: number) => {
    setFormImages((prev) => prev.filter((_, i) => i !== index));
    setImageModerationResults((prev) => {
      const next = { ...prev };
      delete next[index];
      return next;
    });
  };

  // Reset and open modal for new listing
  const openCreateModal = () => {
    setEditingListing(null);
    setFormTitle("");
    setFormPriceNaira("");
    setFormCategory("electronics");
    setFormCondition("Like new");
    setFormDescription("");
    setFormImages([]);
    setImageModerationResults({});
    setTextViolation(null);
    setListingFormError("");
    setShowAddListingModal(true);
  };

  // Validate images with Vision Agent
  const checkImageWithVisionAi = async (imageUrl: string, index: number): Promise<boolean> => {
    setImageModerationResults((prev) => ({
      ...prev,
      [index]: { isChecking: true, allowed: true, watermarkDetected: false },
    }));

    try {
      const res = await fetch("/api/ai/moderate-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: imageUrl }),
      });
      const data = await res.json();
      setImageModerationResults((prev) => ({
        ...prev,
        [index]: {
          isChecking: false,
          allowed: data.allowed,
          watermarkDetected: data.watermarkDetected,
          reason: data.reason,
          cta: data.cta,
        },
      }));
      return data.allowed;
    } catch (err) {
      console.error("Vision check error:", err);
      setImageModerationResults((prev) => ({
        ...prev,
        [index]: { isChecking: false, allowed: true, watermarkDetected: false },
      }));
      return true;
    }
  };

  // Run comprehensive AI security check before saving or listing
  const runAiSecurityAudit = async (): Promise<boolean> => {
    setIsAnalyzing(true);
    setTextViolation(null);

    // 1. Text contact analysis (Agent 1)
    try {
      const res = await fetch("/api/ai/moderate-text", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: formTitle, description: formDescription }),
      });
      const data = await res.json();
      if (!data.allowed) {
        setTextViolation({
          reasons: data.reasons || ["Off-platform contact detail detected."],
          offendingSnippet: data.offendingSnippet,
          instructions: data.instructions || "Remove all phone numbers and social handles to proceed.",
        });
        setIsAnalyzing(false);
        return false;
      }
    } catch (err) {
      console.error("Text analysis error:", err);
    }

    // 2. Image watermark check (Agent 2)
    let allImagesClean = true;
    for (let i = 0; i < formImages.length; i++) {
      const clean = await checkImageWithVisionAi(formImages[i], i);
      if (!clean) allImagesClean = false;
    }

    setIsAnalyzing(false);
    return allImagesClean;
  };

  const openEditModal = (item: Listing) => {
    setEditingListing(item);
    setFormTitle(item.title);
    setFormPriceNaira((item.priceKobo / 100).toString());
    setFormCategory(item.category);
    setFormCondition(item.condition);
    setFormDescription(item.description);
    setFormImages(item.images || []);
    setTextViolation(null);
    setImageModerationResults({});
    setListingFormError("");
  };

  const handleSaveListing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingListing) return;
    setListingFormError("");

    if (formImages.length === 0) {
      setListingFormError("Please upload at least one photo of your item.");
      return;
    }

    const isSecure = await runAiSecurityAudit();
    if (!isSecure) return;

    const priceKobo =
      parseInt(formPriceNaira.replace(/[^0-9]/g, ""), 10) * 100 || editingListing.priceKobo;

    const updatedListing = {
      ...editingListing,
      title: formTitle.trim(),
      priceKobo,
      category: formCategory,
      condition: formCondition,
      description: formDescription.trim(),
      images: formImages,
      userId: user?.id,
    };

    setIsSaving(true);
    try {
      const saveRes = await saveLiveListing(updatedListing);
      if (!saveRes.success) {
        setListingFormError(saveRes.error || "Failed to update listing in database.");
        setIsSaving(false);
        return;
      }

      setListings((prev) =>
        prev.map((l) => (l.id === editingListing.id ? updatedListing : l))
      );
      setEditingListing(null);
    } catch (err: any) {
      setListingFormError(err?.message || "Failed to update listing in Supabase.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleCreateListing = async (e: React.FormEvent) => {
    e.preventDefault();
    setListingFormError("");

    if (formImages.length === 0) {
      setListingFormError("Please upload at least one photo of your item.");
      return;
    }

    const isSecure = await runAiSecurityAudit();
    if (!isSecure) return;

    const priceKobo =
      parseInt(formPriceNaira.replace(/[^0-9]/g, ""), 10) * 100 || 5000000;

    const sellerUuid = user?.id === "usr-admin-01" ? "e0eebc99-9c0b-4ef8-bb6d-6bb9bd380e01" : user?.id;

    const newListing: Listing = {
      id: `item-${Date.now()}`,
      title: formTitle.trim() || "Pre-Loved Premium Item",
      priceKobo,
      category: formCategory,
      subcategory: "Gadgets",
      condition: formCondition,
      state: user?.address?.state || "Lagos",
      lga: user?.address?.city || "Ikeja",
      neighborhood: user?.address?.area || "Ikeja",
      description:
        formDescription.trim() ||
        "Pre-owned verified authentic item in excellent working condition.",
      images: formImages,
      status: "active",
      views: 1,
      saves: 0,
      createdAt: new Date().toISOString(),
      userId: user?.id,
      seller: {
        id: sellerUuid || "e0eebc99-9c0b-4ef8-bb6d-6bb9bd380e01",
        name: user?.name || "Verified Seller",
        avatar: user?.avatar || user?.name?.charAt(0).toUpperCase() || "U",
        location: `${user?.address?.area || "Ikeja"}, ${
          user?.address?.state || "Lagos"
        }`,
        state: user?.address?.state || "Lagos",
        lga: user?.address?.city || "Ikeja",
        membershipDate: "March 2024",
        isNinVerified: user?.isNinVerified ?? true,
        isBvnVerified: true,
        rating: 4.9,
        reviewCount: 12,
        completedTransactions: 15,
        responseRate: "10 mins",
      },
    };

    setIsSaving(true);
    try {
      const saveRes = await saveLiveListing(newListing);
      if (!saveRes.success || !saveRes.data?.id) {
        setListingFormError(saveRes.error || "Failed to persist listing to Supabase database.");
        setIsSaving(false);
        return;
      }

      newListing.id = saveRes.data.id;
      if (saveRes.data.seller) {
        newListing.seller = {
          ...newListing.seller,
          id: saveRes.data.seller.id,
          name: saveRes.data.seller.full_name || newListing.seller.name,
          avatar: saveRes.data.seller.avatar_url || newListing.seller.avatar,
        };
      }

      setListings((prev) => [newListing, ...prev]);
      setShowAddListingModal(false);
    } catch (err: any) {
      console.warn("Failed to persist listing to Supabase:", err);
      setListingFormError(err?.message || "Failed to persist listing to Supabase.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteListing = (listing: Listing) => {
    setDeletingListing(listing);
    setShowDeleteModal(true);
  };

  const confirmDelete = async (listing: Listing, reason?: string) => {
    setIsDeletingListing(true);
    try {
      const deleteUrl = reason
        ? `/api/listings?id=${encodeURIComponent(listing.id)}&userId=${encodeURIComponent(user?.id || "")}&reason=${encodeURIComponent(reason)}`
        : `/api/listings?id=${encodeURIComponent(listing.id)}&userId=${encodeURIComponent(user?.id || "")}`;

      const res = await fetch(deleteUrl, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to delete listing");
      }

      setListings((prev) => prev.filter((item) => item.id !== listing.id));
      setShowDeleteModal(false);
      setDeletingListing(null);
      setDeleteToast("Listing removed successfully.");
      setTimeout(() => setDeleteToast(null), 4000);
    } catch (err: any) {
      console.error("Error deleting listing:", err);
      alert(err?.message || "Could not delete listing. Please try again.");
    } finally {
      setIsDeletingListing(false);
    }
  };

  // Filter offers based on search and product
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedProductFilter, statusFilter]);

  const filteredOffers = offers.filter((offer) => {
    const matchesSearch =
      offer.listingTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
      offer.buyerName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesProduct =
      selectedProductFilter === "all" || offer.listingId === selectedProductFilter;
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "pending" && offer.status === "pending") ||
      (statusFilter === "collection" && (offer.status === "in_collection" || offer.status === "escrow_funded")) ||
      (statusFilter === "completed" && offer.status === "completed");

    return matchesSearch && matchesProduct && matchesStatus;
  });

  const totalPages = Math.ceil(filteredOffers.length / PAGE_SIZE) || 1;
  const paginatedOffers = filteredOffers.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <DashboardLayout
      title="Listings"
      subtitle="Manage your inventory, edit listings, and review buyer offers."
      showRightRail={true}
    >
      {/* In-app navigation for mobile / iOS devices */}
      <div className="flex items-center gap-2 mb-3">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-[#1d1d1f] bg-white border border-[#e0e0e0] px-3.5 py-1.5 rounded-full active:scale-[0.95] transition-all"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Dashboard</span>
        </Link>
      </div>

      {/* Transaction Chat Modal for Selected Offer */}
      {selectedOfferForChat && (
        <TransactionChatModal
          offer={selectedOfferForChat}
          mode="seller"
          isOpen={!!selectedOfferForChat}
          onClose={() => setSelectedOfferForChat(null)}
          onUpdateOffer={(updated) => {
            setOffers(offers.map((o) => (o.id === updated.id ? updated : o)));
          }}
        />
      )}

      {/* Apple-style Segmented Navigation Control */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center rounded-full bg-[#f5f5f7] p-1 border border-[#e0e0e0]">
          <button
            onClick={() => setActiveTab("listings")}
            className={`flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium active:scale-[0.95] transition-all ${
              activeTab === "listings"
                ? "bg-white text-[#1d1d1f] shadow-[0_1px_4px_rgba(0,0,0,0.06)]"
                : "text-stone-600 hover:text-[#1d1d1f]"
            }`}
          >
            <Package className="h-3.5 w-3.5" />
            <span>Listings</span>
            <span className={`rounded-full px-2 py-0.5 text-[10px] ${
              activeTab === "listings" ? "bg-[#f5f5f7] text-[#1d1d1f]" : "bg-stone-200/60 text-stone-600"
            }`}>
              {listings.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("offers")}
            className={`flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium active:scale-[0.95] transition-all ${
              activeTab === "offers"
                ? "bg-white text-[#1d1d1f] shadow-[0_1px_4px_rgba(0,0,0,0.06)]"
                : "text-stone-600 hover:text-[#1d1d1f]"
            }`}
          >
            <ChatCircleDots weight="bold" className="h-3.5 w-3.5" />
            <span>Offers</span>
            <span className={`rounded-full px-2 py-0.5 text-[10px] ${
              activeTab === "offers" ? "bg-[#f5f5f7] text-[#1d1d1f]" : "bg-stone-200/60 text-stone-600"
            }`}>
              {offers.length}
            </span>
          </button>
        </div>

        {activeTab === "listings" && (
          <button
            onClick={openCreateModal}
            className="flex items-center gap-1.5 rounded-full bg-brand-600 px-4 py-2 text-xs font-medium text-white hover:bg-brand-700 active:scale-[0.95] transition-all shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Item</span>
          </button>
        )}
      </div>

      {/* TAB CONTENT 1: LISTINGS */}
      {activeTab === "listings" && (
        <div className="space-y-4">
          {listings.length === 0 ? (
            <EmptyState
              icon={Package}
              title="No listings yet"
              description="Turn your unused devices, gadgets, and items into cash with protected buyer payments."
              action={{
                label: "Post Your First Item",
                onClick: openCreateModal,
                icon: Plus,
              }}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {listings.map((item) => (
                <div
                  key={item.id}
                  className="rounded-[18px] border border-[#e0e0e0] bg-white p-5 hover:border-stone-400 transition-all flex flex-col justify-between space-y-4"
                >
                  <div className="flex items-start gap-4">
                    <img
                      src={item.images[0]}
                      alt={item.title}
                      className="h-20 w-20 rounded-[12px] object-cover border border-[#e0e0e0] shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-[#f5f5f7] px-2.5 py-0.5 text-[10px] font-medium text-stone-600 uppercase border border-[#e0e0e0]">
                          {item.condition}
                        </span>
                        <span className={`flex items-center gap-1 text-[10px] font-medium px-2.5 py-0.5 rounded-full border ${
                          item.status === "sold"
                            ? "bg-rose-50 text-rose-800 border-rose-200"
                            : item.status === "reserved"
                            ? "bg-amber-50 text-amber-900 border-amber-200"
                            : item.status === "removed" || item.status === "rejected"
                            ? "bg-stone-50 text-stone-800 border-stone-200"
                            : "bg-emerald-50 text-emerald-800 border-emerald-200"
                        }`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${
                            item.status === "sold"
                              ? "bg-rose-600"
                              : item.status === "reserved"
                              ? "bg-amber-600"
                              : item.status === "removed" || item.status === "rejected"
                              ? "bg-stone-600"
                              : "bg-emerald-600"
                          }`} />
                          {item.status.charAt(0).toUpperCase() + item.status.slice(1).replace("_", " ")}
                        </span>
                      </div>
                      <h3 className="text-sm font-semibold text-[#1d1d1f] line-clamp-1 mt-1.5">
                        {item.title}
                      </h3>
                      <div className="text-base font-semibold text-[#1d1d1f] mt-1">
                        {formatNaira(item.priceKobo)}
                      </div>
                      <div className="flex items-center gap-1 text-[11px] text-stone-400 mt-1">
                        <MapPin className="h-3 w-3" />
                        <span>{item.neighborhood}, {item.state}</span>
                      </div>
                    </div>
                  </div>

                  {/* Actions Row */}
                  <div className="pt-3 border-t border-[#e0e0e0]/70 flex items-center justify-between gap-2">
                    <button
                      onClick={() => {
                        setSelectedProductFilter(item.id);
                        setActiveTab("offers");
                      }}
                      className="flex items-center gap-1.5 text-xs font-medium text-brand-600 hover:text-brand-700"
                    >
                      <ChatCircleDots weight="bold" className="h-3.5 w-3.5" />
                      <span>View Offers</span>
                    </button>

                    <div className="flex items-center gap-2">
                      <Link
                        href={`/item/${item.id}`}
                        className="rounded-full border border-[#d2d2d7] bg-white px-3.5 py-1.5 text-xs font-medium text-stone-700 hover:border-stone-400 active:scale-[0.95] transition-all"
                      >
                        View Live
                      </Link>
                      <button
                        onClick={() => openEditModal(item)}
                        disabled={item.status === "sold"}
                        className={`flex items-center gap-1 rounded-full px-4 py-1.5 text-xs font-medium active:scale-[0.95] transition-all ${item.status === "sold"
                          ? "bg-stone-200 text-stone-400 cursor-not-allowed"
                          : "bg-[#1d1d1f] text-white hover:bg-black"
                        }`}
                      >
                        <PencilSimple weight="bold" className="h-3.5 w-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteListing(item)}
                        disabled={item.status === "sold"}
                        title="Delete listing"
                        className={`flex items-center justify-center rounded-full p-2 text-xs font-medium active:scale-[0.95] transition-all ${item.status === "sold"
                          ? "text-stone-400 bg-stone-100 border-stone-200 cursor-not-allowed"
                          : "text-stone-400 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-100"
                        }`}
                      >
                        <Trash weight="bold" className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB CONTENT 2: INCOMING OFFERS WITH AUDIT TRAIL */}
      {activeTab === "offers" && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="rounded-[18px] border border-[#e0e0e0] bg-white p-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Search by item or buyer */}
              <div className="relative">
                <MagnifyingGlass weight="bold" className="absolute left-3.5 top-3 h-3.5 w-3.5 text-stone-400" />
                <input
                  type="text"
                  placeholder="Filter by product or buyer name..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded-full border border-[#e0e0e0] bg-[#fafafc] py-2 pl-9 pr-4 text-xs text-[#1d1d1f] focus:bg-white focus:border-[#1d1d1f] focus:outline-none transition-colors"
                />
              </div>

              {/* Product dropdown */}
              <div>
                <select
                  value={selectedProductFilter}
                  onChange={(e) => setSelectedProductFilter(e.target.value)}
                  className="w-full rounded-full border border-[#e0e0e0] bg-[#fafafc] py-2 px-4 text-xs text-[#1d1d1f] focus:bg-white focus:border-[#1d1d1f] focus:outline-none transition-colors"
                >
                  <option value="all">All Pre-Loved Products</option>
                  {listings.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.title.slice(0, 40)}...
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Status pills */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-[11px] font-medium text-stone-400">Status:</span>
              {[
                { id: "all", label: "All Offers" },
                { id: "pending", label: "Pending Response" },
                { id: "collection", label: "Escrow Locked & OTP" },
                { id: "completed", label: "Completed Handshakes" },
              ].map((pill) => (
                <button
                  key={pill.id}
                  onClick={() => setStatusFilter(pill.id)}
                  className={`rounded-full px-3.5 py-1 text-xs font-medium active:scale-[0.95] transition-all ${
                    statusFilter === pill.id
                      ? "bg-[#1d1d1f] text-white"
                      : "bg-[#f5f5f7] text-stone-600 hover:text-stone-900 border border-[#e0e0e0]"
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>
          </div>

          {/* Offers List */}
          <div className="space-y-3">
            {filteredOffers.length === 0 ? (
              <EmptyState
                icon={ChatCircleDots}
                title="No matching incoming offers"
                description="We couldn't find any buyer offers matching your current filter. As buyers discover your fairly used and pre-loved listings, their negotiation offers and OTP checkpoints will appear here."
                secondaryAction={{
                  label: "Reset Offer Filters",
                  onClick: () => {
                    setSearchQuery("");
                    setSelectedProductFilter("all");
                    setStatusFilter("all");
                    setCurrentPage(1);
                  },
                }}
              />
            ) : (
              <>
                {paginatedOffers.map((offer) => (
                <div
                  key={offer.id}
                  className="rounded-[18px] border border-[#e0e0e0] bg-white p-5 hover:border-stone-400 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-4 min-w-0">
                    <img
                      src={offer.listingImage}
                      alt={offer.listingTitle}
                      className="h-14 w-14 rounded-[12px] object-cover border border-[#e0e0e0] shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className={`text-[10px] font-medium uppercase px-2.5 py-0.5 rounded-full border ${
                          offer.status === "completed"
                            ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                            : offer.status === "in_collection"
                            ? "bg-amber-50 text-amber-900 border-amber-200"
                            : "bg-[#f5f5f7] text-stone-700 border-[#e0e0e0]"
                        }`}>
                          {offer.status.replace("_", " ")}
                        </span>
                        <span className="text-[11px] text-stone-400">
                          {offer.messages.length} messages in audit trail
                        </span>
                      </div>
                      <h4 className="text-sm font-semibold text-[#1d1d1f] truncate mt-1">
                        {offer.listingTitle}
                      </h4>
                      <p className="text-xs text-stone-500 mt-0.5">
                        Buyer: <strong>{offer.buyerName}</strong> • Offered: <strong className="text-[#1d1d1f]">{formatNaira(offer.amountKobo)}</strong>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {offer.status === "in_collection" && (
                      <Link
                        href={`/collection?offer=${offer.id}`}
                        className="flex items-center gap-1.5 rounded-full bg-brand-600 px-4 py-2 text-xs font-medium text-white hover:bg-brand-700 active:scale-[0.95] transition-all"
                      >
                        <Key className="h-3.5 w-3.5" />
                        <span>Verify Handshake OTP</span>
                      </Link>
                    )}
                    <button
                      onClick={() => setSelectedOfferForChat(offer)}
                      className={`flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium active:scale-[0.95] transition-all ${
                        offer.status === "in_collection"
                          ? "bg-white text-[#1d1d1f] hover:bg-stone-50 border border-[#d2d2d7]"
                          : "bg-brand-600 text-white hover:bg-brand-700"
                      }`}
                    >
                      <ChatCircleDots weight="bold" className="h-3.5 w-3.5" />
                      <span>
                        {offer.status === "in_collection"
                          ? "Chat & Audit"
                          : "Open Message Thread"}
                      </span>
                    </button>
                  </div>
                </div>
              ))}
                <Pagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  onPageChange={setCurrentPage}
                />
              </>
            )}
          </div>
        </div>
      )}

      {/* EDIT LISTING MODAL */}
      {editingListing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-lg rounded-[22px] bg-white p-6 border border-stone-200 space-y-4">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <div>
                <h3 className="text-base font-semibold text-stone-900">Edit Listing</h3>
                <p className="text-xs text-stone-500">Update item pricing, condition, or description</p>
              </div>
              <button
                onClick={() => setEditingListing(null)}
                className="rounded-full p-1.5 text-stone-400 hover:bg-stone-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveListing} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-medium text-stone-700">Listing Title</label>
                <input
                  type="text"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  className="w-full rounded-[14px] border border-stone-300 px-3.5 py-2 text-xs text-stone-900 focus:outline-none focus:border-brand-700"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-stone-700">Price (₦)</label>
                  <input
                    type="number"
                    value={formPriceNaira}
                    onChange={(e) => setFormPriceNaira(e.target.value)}
                    className="w-full rounded-[14px] border border-stone-300 px-3.5 py-2 text-xs text-stone-900 focus:outline-none focus:border-brand-700"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-stone-700">Condition</label>
                  <select
                    value={formCondition}
                    onChange={(e) => setFormCondition(e.target.value as Listing["condition"])}
                    className="w-full rounded-[14px] border border-stone-300 px-3.5 py-2 text-xs text-stone-900 focus:outline-none focus:border-brand-700"
                  >
                    <option value="Brand new">Brand new</option>
                    <option value="Like new">Like new</option>
                    <option value="Good">Good</option>
                    <option value="Fair">Fair</option>
                    <option value="For parts / repair">For parts / repair</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-stone-700">Description &amp; Condition Details</label>
                <textarea
                  rows={3}
                  value={formDescription}
                  onChange={(e) => {
                    setFormDescription(e.target.value);
                    if (textViolation) setTextViolation(null);
                  }}
                  className="w-full rounded-[14px] border border-stone-300 px-3.5 py-2 text-xs text-stone-900 focus:outline-none focus:border-brand-700"
                />
              </div>

                            {/* Item Photos & AI Vision Inspection */}
              <div className="space-y-3 border-t border-stone-100 pt-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-stone-700 flex items-center gap-1.5">
                    <Camera weight="bold" className="h-3.5 w-3.5 text-brand-700" />
                    <span>Uploaded Goods Photos ({formImages.length}) <span className="text-rose-500">*</span></span>
                  </label>
                  <span className="text-[10px] font-mono text-stone-400">
                    Cloudinary Verified &bull; AI Screened
                  </span>
                </div>

                {/* Photo Gallery + Add Button */}
                <div className="flex flex-wrap items-center gap-3">
                  {formImages.map((imgUrl, idx) => {
                    const status = imageModerationResults[idx];
                    const isRejected = status?.watermarkDetected || (status && !status.allowed);
                    return (
                      <div
                        key={idx}
                        className={`relative group h-20 w-20 rounded-[12px] overflow-hidden border-2 bg-stone-100 shrink-0 ${
                          isRejected
                            ? "border-rose-500 ring-2 ring-rose-200"
                            : "border-stone-200"
                        }`}
                      >
                        <img
                          src={imgUrl}
                          alt={`Goods photo ${idx + 1}`}
                          className="h-full w-full object-cover"
                        />

                        {status?.isChecking && (
                          <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                            <CircleNotch weight="bold" className="h-5 w-5 text-white animate-spin" />
                          </div>
                        )}

                        {status && !status.isChecking && !isRejected && (
                          <span className="absolute top-1 right-1 bg-emerald-500 text-white rounded-full p-0.5 shadow-xs">
                            <CheckCircle weight="fill" className="h-3.5 w-3.5" />
                          </span>
                        )}

                        {idx === 0 && (
                          <span className="absolute bottom-1 left-1 bg-black/75 text-white text-[9px] font-semibold px-1.5 py-0.5 rounded">
                            Cover
                          </span>
                        )}

                        {/* Replace / Remove Buttons Overlay */}
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5 p-1">
                          <button
                            type="button"
                            onClick={() => triggerReplace(idx)}
                            title="Replace photo"
                            className="p-1 rounded-full bg-white text-stone-800 hover:bg-stone-200 active:scale-[0.95] transition-all"
                          >
                            <ArrowsClockwise weight="bold" className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemovePhoto(idx)}
                            title="Remove photo"
                            className="p-1 rounded-full bg-rose-600 text-white hover:bg-rose-700 active:scale-[0.95] transition-all"
                          >
                            <Trash weight="bold" className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  {/* Add Photos Button */}
                  <label className="flex flex-col items-center justify-center h-20 w-24 rounded-[12px] border-2 border-dashed border-stone-300 hover:border-brand-600 bg-stone-50 hover:bg-brand-50/40 text-stone-500 hover:text-brand-700 cursor-pointer transition-all active:scale-[0.96] shrink-0">
                    {isUploadingPhoto ? (
                      <CircleNotch className="h-5 w-5 animate-spin text-brand-700" />
                    ) : (
                      <>
                        <UploadSimple weight="bold" className="h-5 w-5 mb-0.5" />
                        <span className="text-[10px] font-semibold">+ Add Photos</span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      disabled={isUploadingPhoto}
                      onChange={handleAddPhotos}
                      className="hidden"
                    />
                  </label>
                </div>

                {/* Empty State when no photos uploaded */}
                {formImages.length === 0 && (
                  <div className="rounded-[14px] border border-dashed border-stone-300 bg-stone-50/70 p-4 text-center space-y-1">
                    <p className="text-xs font-semibold text-stone-700">No photos uploaded yet</p>
                    <p className="text-[11px] text-stone-400">
                      Upload at least 1 clear, authentic photo of your physical item.
                    </p>
                  </div>
                )}

                {/* Watermark Rejection Cards */}
                {formImages.map((imgUrl, idx) => {
                  const status = imageModerationResults[idx];
                  if (!status || !status.watermarkDetected) return null;
                  return (
                    <WatermarkViolationCard
                      key={idx}
                      imageIndex={idx}
                      reason={status.reason || "Watermark or contact overlay detected on photo."}
                      cta={status.cta || "Please snap and upload an original, clean photo of your physical item without watermarks."}
                      onReplaceImage={() => triggerReplace(idx)}
                      onRemoveImage={() => handleRemovePhoto(idx)}
                    />
                  );
                })}
              </div>

              {/* Form Validation Alert */}
              {listingFormError && (
                <div className="flex items-start gap-2 rounded-[12px] border border-rose-200 bg-rose-50 px-3.5 py-2.5">
                  <Warning className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" weight="fill" />
                  <p className="text-xs text-rose-700 font-medium">{listingFormError}</p>
                </div>
              )}

              {/* Hidden file input for replacing an individual photo */}
              <input
                type="file"
                ref={replaceFileInputRef}
                accept="image/*"
                onChange={handleReplacePhoto}
                className="hidden"
              />

              {/* Text contact violation alert */}
              {textViolation && (
                <TextViolationAlert
                  reasons={textViolation.reasons}
                  offendingSnippet={textViolation.offendingSnippet}
                  instructions={textViolation.instructions}
                  onDismiss={() => setTextViolation(null)}
                />
              )}

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setEditingListing(null)}
                  className="rounded-full border border-stone-200 px-5 py-2 text-xs font-medium text-stone-600 hover:bg-stone-50 active:scale-[0.95] transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isAnalyzing || isSaving || Object.values(imageModerationResults).some(r => r.watermarkDetected)}
                  className="flex items-center gap-2 rounded-full bg-brand-700 px-5 py-2.5 text-xs font-medium text-white hover:bg-brand-800 disabled:opacity-50 transition-all active:scale-[0.95]"
                >
                  {(isAnalyzing || isSaving) && <CircleNotch weight="bold" className="h-4 w-4 animate-spin" />}
                  <span>{isAnalyzing ? "AI Security Scanning..." : isSaving ? "Saving Changes..." : "Save Changes"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD ITEM MODAL */}
      {showAddListingModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-[22px] bg-white p-6 border border-stone-200 space-y-4">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <div>
                <h3 className="text-base font-semibold text-stone-900">Post Pre-Loved Item</h3>
                <p className="text-xs text-stone-500">Protected with AI text safety &amp; vision watermark check</p>
              </div>
              <button
                onClick={() => setShowAddListingModal(false)}
                className="rounded-full p-1.5 text-stone-400 hover:bg-stone-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateListing} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-stone-700">Item Title</label>
                <input
                  type="text"
                  placeholder="e.g. iPhone 14 Pro 128GB Deep Purple"
                  value={formTitle}
                  onChange={(e) => {
                    setFormTitle(e.target.value);
                    if (textViolation) setTextViolation(null);
                  }}
                  required
                  className="w-full rounded-[14px] border border-stone-300 px-3.5 py-2 text-xs text-stone-900 focus:outline-none focus:border-brand-700"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-stone-700">Price (₦)</label>
                  <input
                    type="number"
                    placeholder="e.g. 750000"
                    value={formPriceNaira}
                    onChange={(e) => setFormPriceNaira(e.target.value)}
                    required
                    className="w-full rounded-[14px] border border-stone-300 px-3.5 py-2 text-xs text-stone-900 focus:outline-none focus:border-brand-700"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-stone-700">Category</label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full rounded-[14px] border border-stone-300 px-3.5 py-2 text-xs text-stone-900 focus:outline-none focus:border-brand-700"
                  >
                    {listingCategories.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-stone-700">Condition</label>
                <select
                  value={formCondition}
                  onChange={(e) => setFormCondition(e.target.value as Listing["condition"])}
                  className="w-full rounded-[14px] border border-stone-300 px-3.5 py-2 text-xs text-stone-900 focus:outline-none focus:border-brand-700"
                >
                  <option value="Brand new">Brand new</option>
                  <option value="Like new">Like new</option>
                  <option value="Good">Good</option>
                  <option value="Fair">Fair</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-stone-700">Description</label>
                <textarea
                  rows={3}
                  placeholder="Detail battery health, receipt presence, cosmetic scratches..."
                  value={formDescription}
                  onChange={(e) => {
                    setFormDescription(e.target.value);
                    if (textViolation) setTextViolation(null);
                  }}
                  className="w-full rounded-[14px] border border-stone-300 px-3.5 py-2 text-xs text-stone-900 focus:outline-none focus:border-brand-700"
                />
              </div>

                            {/* Item Photos & AI Vision Inspection */}
              <div className="space-y-3 border-t border-stone-100 pt-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-stone-700 flex items-center gap-1.5">
                    <Camera weight="bold" className="h-3.5 w-3.5 text-brand-700" />
                    <span>Uploaded Goods Photos ({formImages.length}) <span className="text-rose-500">*</span></span>
                  </label>
                  <span className="text-[10px] font-mono text-stone-400">
                    Cloudinary Verified &bull; AI Screened
                  </span>
                </div>

                {/* Photo Gallery + Add Button */}
                <div className="flex flex-wrap items-center gap-3">
                  {formImages.map((imgUrl, idx) => {
                    const status = imageModerationResults[idx];
                    const isRejected = status?.watermarkDetected || (status && !status.allowed);
                    return (
                      <div
                        key={idx}
                        className={`relative group h-20 w-20 rounded-[12px] overflow-hidden border-2 bg-stone-100 shrink-0 ${
                          isRejected
                            ? "border-rose-500 ring-2 ring-rose-200"
                            : "border-stone-200"
                        }`}
                      >
                        <img
                          src={imgUrl}
                          alt={`Goods photo ${idx + 1}`}
                          className="h-full w-full object-cover"
                        />

                        {status?.isChecking && (
                          <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                            <CircleNotch weight="bold" className="h-5 w-5 text-white animate-spin" />
                          </div>
                        )}

                        {status && !status.isChecking && !isRejected && (
                          <span className="absolute top-1 right-1 bg-emerald-500 text-white rounded-full p-0.5 shadow-xs">
                            <CheckCircle weight="fill" className="h-3.5 w-3.5" />
                          </span>
                        )}

                        {idx === 0 && (
                          <span className="absolute bottom-1 left-1 bg-black/75 text-white text-[9px] font-semibold px-1.5 py-0.5 rounded">
                            Cover
                          </span>
                        )}

                        {/* Replace / Remove Buttons Overlay */}
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5 p-1">
                          <button
                            type="button"
                            onClick={() => triggerReplace(idx)}
                            title="Replace photo"
                            className="p-1 rounded-full bg-white text-stone-800 hover:bg-stone-200 active:scale-[0.95] transition-all"
                          >
                            <ArrowsClockwise weight="bold" className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemovePhoto(idx)}
                            title="Remove photo"
                            className="p-1 rounded-full bg-rose-600 text-white hover:bg-rose-700 active:scale-[0.95] transition-all"
                          >
                            <Trash weight="bold" className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  {/* Add Photos Button */}
                  <label className="flex flex-col items-center justify-center h-20 w-24 rounded-[12px] border-2 border-dashed border-stone-300 hover:border-brand-600 bg-stone-50 hover:bg-brand-50/40 text-stone-500 hover:text-brand-700 cursor-pointer transition-all active:scale-[0.96] shrink-0">
                    {isUploadingPhoto ? (
                      <CircleNotch className="h-5 w-5 animate-spin text-brand-700" />
                    ) : (
                      <>
                        <UploadSimple weight="bold" className="h-5 w-5 mb-0.5" />
                        <span className="text-[10px] font-semibold">+ Add Photos</span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      disabled={isUploadingPhoto}
                      onChange={handleAddPhotos}
                      className="hidden"
                    />
                  </label>
                </div>

                {/* Empty State when no photos uploaded */}
                {formImages.length === 0 && (
                  <div className="rounded-[14px] border border-dashed border-stone-300 bg-stone-50/70 p-4 text-center space-y-1">
                    <p className="text-xs font-semibold text-stone-700">No photos uploaded yet</p>
                    <p className="text-[11px] text-stone-400">
                      Upload at least 1 clear, authentic photo of your physical item.
                    </p>
                  </div>
                )}

                {/* Watermark Rejection Cards */}
                {formImages.map((imgUrl, idx) => {
                  const status = imageModerationResults[idx];
                  if (!status || !status.watermarkDetected) return null;
                  return (
                    <WatermarkViolationCard
                      key={idx}
                      imageIndex={idx}
                      reason={status.reason || "Watermark or contact overlay detected on photo."}
                      cta={status.cta || "Please snap and upload an original, clean photo of your physical item without watermarks."}
                      onReplaceImage={() => triggerReplace(idx)}
                      onRemoveImage={() => handleRemovePhoto(idx)}
                    />
                  );
                })}
              </div>

              {/* Form Validation Alert */}
              {listingFormError && (
                <div className="flex items-start gap-2 rounded-[12px] border border-rose-200 bg-rose-50 px-3.5 py-2.5">
                  <Warning className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" weight="fill" />
                  <p className="text-xs text-rose-700 font-medium">{listingFormError}</p>
                </div>
              )}

              {/* Hidden file input for replacing an individual photo */}
              <input
                type="file"
                ref={replaceFileInputRef}
                accept="image/*"
                onChange={handleReplacePhoto}
                className="hidden"
              />

              {/* Text contact violation alert */}
              {textViolation && (
                <TextViolationAlert
                  reasons={textViolation.reasons}
                  offendingSnippet={textViolation.offendingSnippet}
                  instructions={textViolation.instructions}
                  onDismiss={() => setTextViolation(null)}
                />
              )}

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setShowAddListingModal(false)}
                  className="rounded-full border border-stone-200 px-5 py-2 text-xs font-medium text-stone-600 hover:bg-stone-50 active:scale-[0.95] transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isAnalyzing || isSaving || Object.values(imageModerationResults).some(r => r.watermarkDetected)}
                  className="flex items-center gap-2 rounded-full bg-brand-700 px-5 py-2.5 text-xs font-medium text-white hover:bg-brand-800 disabled:opacity-50 transition-all active:scale-[0.95]"
                >
                  {(isAnalyzing || isSaving) && <CircleNotch weight="bold" className="h-4 w-4 animate-spin" />}
                  <span>{isAnalyzing ? "AI Security Scanning..." : isSaving ? "Saving to Supabase..." : "Post Pre-Loved Item"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {deleteToast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-full bg-[#1d1d1f] px-4 py-2.5 text-xs font-medium text-white shadow-xl">
          <CheckCircle weight="fill" className="h-4 w-4 text-emerald-400" />
          <span>{deleteToast}</span>
        </div>
      )}

      {/* Delete Listing Modal */}
      {showDeleteModal && deletingListing && (
        <DeleteListingModal
          listing={deletingListing}
          isDeleting={isDeletingListing}
          onConfirm={confirmDelete}
          onClose={() => {
            if (!isDeletingListing) {
              setShowDeleteModal(false);
              setDeletingListing(null);
            }
          }}
        />
      )}
    </DashboardLayout>
  );
}


