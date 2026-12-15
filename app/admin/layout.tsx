import type { Metadata } from "next";
import { Inter, Cairo } from "next/font/google";
import "../globals.css";
import AdminLayoutClient from "./layout-client";
import { CurrencyProvider } from "@/lib/contexts/CurrencyContext";
import AppProviders from "@/provider/Providers";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { Toaster } from "@/components/ui/sonner";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  weight: ["400", "600", "700"],
  variable: "--font-arabic",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Luxus Admin",
  description: "Admin panel for Luxus Car Rental",
  icons: {
    icon: "/icon.png",
  },
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html suppressHydrationWarning>
      <body
        className={`${inter.variable} ${cairo.variable} ${inter.className}`}>
        <AppProviders>
          <NuqsAdapter>
            <CurrencyProvider>
              <AdminLayoutClient>{children}</AdminLayoutClient>
            </CurrencyProvider>
          </NuqsAdapter>
          <Toaster />
        </AppProviders>
      </body>
    </html>
  );
}
