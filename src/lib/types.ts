export type ItemCondition = 
  | "Brand new" 
  | "Like new" 
  | "Good" 
  | "Fair" 
  | "For parts / repair";

export type ListingStatus = 
  | "draft" 
  | "pending_review" 
  | "active" 
  | "reserved" 
  | "sold" 
  | "rejected" 
  | "removed";

export interface SellerProfile {
  id: string;
  name: string;
  avatar: string;
  location: string;
  state: string;
  lga: string;
  membershipDate: string;
  isNinVerified: boolean;
  isBvnVerified: boolean;
  rating: number;
  reviewCount: number;
  completedTransactions: number;
  responseRate: string;
  address?: {
    houseNumber?: string;
    landmark?: string;
    area?: string;
    city?: string;
    state?: string;
  };
}

export interface Listing {
  id: string;
  title: string;
  priceKobo: number; // Stored in kobo (integer)
  originalPriceKobo?: number;
  category: string;
  subcategory: string;
  condition: ItemCondition;
  state: string;
  lga: string;
  neighborhood: string;
  description: string;
  images: string[];
  status: ListingStatus;
  isFeatured?: boolean;
  isNewArrival?: boolean;
  seller: SellerProfile;
  brand?: string;
  createdAt: string;
  views: number;
  saves: number;
  // userId is passed in API request bodies for ownership verification only (not a DB column)
  userId?: string;
}

export type OfferStatus = 
  | "pending" 
  | "accepted" 
  | "rejected" 
  | "countered" 
  | "withdrawn" 
  | "expired"
  | "cancelled"
  | "escrow_funded"
  | "in_collection"
  | "completed";

export interface TransactionAuditMessage {
  id: string;
  sender: "buyer" | "seller" | "system";
  senderName: string;
  text: string;
  timestamp: string;
  type?: "message" | "offer" | "counter" | "accept" | "escrow_lock" | "otp_generated" | "otp_verified" | "completed" | "text" | "offer_counter" | "otp_handshake";
  data?: {
    amountKobo?: number;
    amount_kobo?: number;
    otpCode?: string;
    virtualAccount?: string;
    bankName?: string;
    location?: string;
    acceptedByRole?: "buyer" | "seller";
    acceptedByName?: string;
    cancelledByRole?: "buyer" | "seller";
    commissionKobo?: number;
    [key: string]: any;
  };
}

export interface Offer {
  id: string;
  listingId: string;
  listingTitle: string;
  listingImage: string;
  sellerId: string;
  sellerName: string;
  buyerId: string;
  buyerName: string;
  buyerAvatar?: string;
  amountKobo: number;
  originalPriceKobo?: number;
  counterAmountKobo?: number;
  /** Highest competing bid, set only on the buyer's own open offers when it beats theirs. */
  higherBidKobo?: number;
  status: OfferStatus;
  message?: string;
  createdAt: string;
  updatedAt: string;
  otpCode?: string;
  isOtpVerified?: boolean;
  sellerAddress?: {
    houseNumber?: string;
    landmark?: string;
    area?: string;
    city?: string;
    state?: string;
  };
  messages: TransactionAuditMessage[];
}

export type TransactionStatus = 
  | "OFFER_ACCEPTED"
  | "AWAITING_PAYMENT"
  | "PAYMENT_PROCESSING"
  | "PAYMENT_CONFIRMED"
  | "AWAITING_COLLECTION"
  | "COLLECTION_SCHEDULED"
  | "COLLECTION_AUTHENTICATION"
  | "COLLECTED"
  | "SETTLEMENT_PENDING"
  | "COMPLETED"
  | "DISPUTED"
  | "REFUNDED"
  | "CANCELLED";

export interface Transaction {
  id: string;
  listingId: string;
  listingTitle: string;
  listingImage: string;
  buyerId: string;
  buyerName: string;
  sellerId: string;
  sellerName: string;
  salePriceKobo: number;
  commissionKobo: number; // 10% platform fee
  sellerPayoutKobo: number; // 90% net
  status: TransactionStatus;
  collectionLocation: string;
  collectionSlot?: string;
  otpCodeHash?: string;
  isOtpVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LedgerEntry {
  id: string;
  transactionId: string;
  timestamp: string;
  account: 
    | "Buyer Funds Held in Escrow"
    | "Platform Commission Revenue (10%)"
    | "Seller Payable"
    | "Settlement Clearing Reserve";
  debitKobo: number;
  creditKobo: number;
  reference: string;
}

export interface DisputeRecord {
  id: string;
  transactionId: string;
  buyerName: string;
  sellerName: string;
  listingTitle: string;
  amountKobo: number;
  reason: string;
  status: "opened" | "under_review" | "resolved_buyer" | "resolved_seller";
  openedAt: string;
}

export type NotificationType =
  | "offer_made"
  | "offer_accepted"
  | "offer_countered"
  | "offer_rejected"
  | "offer_cancelled"
  | "higher_bid"
  | "item_sold"
  | "escrow_funded"
  | "in_collection"
  | "transaction_completed"
  | "review_requested"
  | "system_message";

export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  data: Record<string, any>;
  read: boolean;
  createdAt: string;
}
