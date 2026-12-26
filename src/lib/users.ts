export interface UserAddress {
  houseNumber: string; // STRICTLY PRIVATE - NEVER SHOWN PUBLICLY
  landmark: string;    // PRIVATE - HANDOVER ONLY
  area: string;        // PUBLIC (e.g. "Computer Village", "Ikeja GRA")
  city: string;        // PUBLIC (e.g. "Ikeja", "Surulere")
  state: string;       // PUBLIC (e.g. "Lagos", "Abuja (FCT)")
}

export interface NotificationPreferences {
  push: boolean;
  whatsapp: boolean;
  email: boolean;
}

/** The signed-in user as held in the browser. Never put a password or secret here. */
export interface UserAccount {
  id: string;
  email: string;
  name: string;
  phone: string;
  phoneVerified: boolean;
  role: "admin" | "verified_seller" | "verified_user" | "user";
  isNinVerified: boolean;
  isBvnVerified: boolean;
  dateOfBirth?: string;
  avatar: string;
  address: UserAddress;
  notifications: NotificationPreferences;
  createdAt: string;
}

/**
 * Public profile display helper:
 * Strictly exposes ONLY area, city, and state.
 * House number and landmark are NEVER returned or displayed publicly.
 */
export function formatPublicLocation(address: UserAddress): string {
  return `${address.area}, ${address.city}, ${address.state}`;
}
