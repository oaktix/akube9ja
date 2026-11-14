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
  role: "admin" | "verified_seller" | "verified_user" | "user";
  isNinVerified: boolean;
  isBvnVerified: boolean;
  avatar: string;
  address: UserAddress;
  notificationsEnabled: boolean;
  createdAt: string;
}

export const SEEDED_ACCOUNTS: SeededAccount[] = [
  {
    id: "usr-admin-01",
    email: "admin@akube9ja.com",
    password: "Admin123!",
    name: "Chinedu Admin",
    phone: "08090001122",
    role: "admin",
    isNinVerified: true,
    isBvnVerified: true,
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
  {
    id: "usr-seller-01",
    email: "seller@akube9ja.com",
    password: "Seller123!",
    name: "Emeka Okafor",
    phone: "08034567890",
    role: "verified_seller",
    isNinVerified: true, // IMMUTABLE NAME
    isBvnVerified: true,
    avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80",
    address: {
      houseNumber: "No. 14B",
      landmark: "Near Slot Building",
      area: "Computer Village",
      city: "Ikeja",
      state: "Lagos",
    },
    notificationsEnabled: true,
    createdAt: "2024-03-15",
  },
  {
    id: "usr-buyer-01",
    email: "buyer@akube9ja.com",
    password: "Buyer123!",
    name: "Tunde Bakare",
    phone: "08029876543",
    role: "verified_user",
    isNinVerified: true, // IMMUTABLE NAME
    isBvnVerified: false,
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80",
    address: {
      houseNumber: "Flat 4, Block 2",
      landmark: "Behind National Stadium",
      area: "Surulere",
      city: "Lagos",
      state: "Lagos",
    },
    notificationsEnabled: true,
    createdAt: "2024-06-20",
  },
  {
    id: "usr-user-01",
    email: "user@akube9ja.com",
    password: "User123!",
    name: "Amina Yusuf",
    phone: "08031234567",
    role: "user",
    isNinVerified: false, // CAN EDIT NAME
    isBvnVerified: false,
    avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80",
    address: {
      houseNumber: "22",
      landmark: "Beside Bodija Market",
      area: "Bodija",
      city: "Ibadan",
      state: "Oyo",
    },
    notificationsEnabled: false,
    createdAt: "2024-11-01",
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

