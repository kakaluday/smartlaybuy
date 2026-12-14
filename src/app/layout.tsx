import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { CartProvider } from "@/components/CartProvider";
import { AnnouncementBar, SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { SmartChatbot } from "@/components/SmartChatbot";
import "./globals.css";

const body = Geist({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const mono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "https://smartlaybuy.com"),
  title: {
    default: "Smart Laybuy — NZ gadget layby from $20/week",
    template: "%s · Smart Laybuy",
  },
  description:
    "Kiwi-owned layby for phones, TVs, laptops and more. From $20/week, delivered after 10 prompt weekly payments, or buy now at the full listed price. NZ-wide shipping.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en-NZ" className={`${body.variable} ${mono.variable} h-full antialiased`}>
      <body className={`${body.className} flex min-h-full flex-col`}>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <CartProvider>
          <AnnouncementBar />
          <SiteHeader />
          <main id="main" className="flex-1">
            {children}
          </main>
          <SiteFooter />
          <SmartChatbot />
        </CartProvider>
      </body>
    </html>
  );
}
