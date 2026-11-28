export interface UserAddress {
  houseNumber: string; // STRICTLY PRIVATE - NEVER SHOWN PUBLICLY
  landmark: string;    // PRIVATE - HANDOVER ONLY
  area: string;        // PUBLIC (e.g. "Computer Village", "Ikeja GRA")
  city: string;        // PUBLIC (e.g. "Ikeja", "Surulere")
  state: string;       // PUBLIC (e.g. "Lagos", "Abuja (FCT)")
}

export interface SeededAccount {
  id: string;
  email: string;
  password: string; // For mock/credential authentication
  name: string;
  phone: string;
  phoneVerified: boolean;
  role: "admin" | "verified_seller" | "verified_user" | "user";
  isNinVerified: boolean;
  isBvnVerified: boolean;
  dateOfBirth?: string;
  avatar: string;
  address: UserAddress;
  notificationsEnabled: boolean;
  createdAt: string;
}

// Only the platform admin retains a local seeded fallback.
// All real user accounts authenticate exclusively through Supabase Auth.
export const SEEDED_ACCOUNTS: SeededAccount[] = [
  {
    id: "e0eebc99-9c0b-4ef8-bb6d-6bb9bd380e01",
    email: "admin@akube9ja.com",
    password: "Admin123!",
    name: "Chinedu Admin",
    phone: "08090001122",
    phoneVerified: true,
    role: "admin",
    isNinVerified: true,
    isBvnVerified: true,
    dateOfBirth: "1985-06-15",
    avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80",
    address: {
      houseNumber: "Plot 12",
      landmark: "Opposite Federal Secretariat",
      area: "Central Business District",
      city: "Abuja",
      state: "Abuja (FCT)",
    },
    notificationsEnabled: true,
    createdAt: "2024-01-01",
  },
];

/**
 * Public profile display helper:
 * Strictly exposes ONLY area, city, and state.
 * House number and landmark are NEVER returned or displayed publicly.
 */
export function formatPublicLocation(address: UserAddress): string {
  return `${address.area}, ${address.city}, ${address.state}`;
}

