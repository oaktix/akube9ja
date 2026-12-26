import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { SmoothScrollProvider } from "@/components/ui/SmoothScrollProvider";
import { AuthProvider } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import { SavedItemsProvider } from "@/context/SavedItemsContext";
import { AppLayoutWrapper } from "@/components/layout/AppLayoutWrapper";
import { CookieConsent } from "@/components/ui/CookieConsent";
import { PwaController } from "@/components/pwa/PwaController";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const viewport: Viewport = {
  themeColor: "#FA6D10",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "https://akube9ja.com"),
  title: "Akube9ja | Nigeria's Verified Home for Pre-loved Items",
  description:
    "Nigeria's verified marketplace for pre-loved and fairly used items. Buy and sell phones, MacBooks, fashion, and home goods with 100% protected payments and verified identity.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Akube9ja",
  },
  icons: {
    icon: "/brand/favicon-dark.png",
    shortcut: "/favicon.ico",
    apple: "/apple-touch-icon.png",
  },
  openGraph: {
    type: "website",
    siteName: "Akube9ja",
    title: "Akube9ja | Nigeria's Verified Home for Pre-loved Items",
    description:
      "Nigeria's verified marketplace for pre-loved and fairly used items. Buy and sell phones, MacBooks, fashion, and home goods with 100% protected payments and verified identity.",
    images: [
      {
        url: "/icons/icon-512.png",
        width: 512,
        height: 512,
        alt: "Akube9ja — Nigeria's Verified Marketplace",
      },
    ],
  },
  twitter: {
    card: "summary",
    title: "Akube9ja | Nigeria's Verified Home for Pre-loved Items",
    description:
      "Nigeria's verified marketplace for pre-loved and fairly used items. Buy and sell phones, MacBooks, fashion, and home goods with 100% protected payments and verified identity.",
    images: ["/icons/icon-512.png"],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-screen flex flex-col bg-surface text-stone-900 antialiased selection:bg-brand-500 selection:text-white">
        <AuthProvider>
          <CartProvider>
            <SavedItemsProvider>
              <SmoothScrollProvider>
                <PwaController />
                <AppLayoutWrapper>{children}</AppLayoutWrapper>
                <CookieConsent />
              </SmoothScrollProvider>
            </SavedItemsProvider>
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
