import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { CartProvider } from "@/components/CartProvider";
import { AnnouncementBar, SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { SmartChatbot } from "@/components/SmartChatbot";
import "./globals.css";

const body = Plus_Jakarta_Sans({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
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
    <html lang="en-NZ" className={`${body.variable} h-full antialiased`}>
      <body className={`${body.className} flex min-h-full flex-col`}>
        <CartProvider>
          <AnnouncementBar />
          <SiteHeader />
          <main className="flex-1">{children}</main>
          <SiteFooter />
          <SmartChatbot />
        </CartProvider>
      </body>
    </html>
  );
}
