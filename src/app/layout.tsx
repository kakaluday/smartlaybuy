import type { Metadata } from "next";
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
import { CartProvider } from "@/components/CartProvider";
import { MotionProvider } from "@/components/MotionProvider";
import { appUrl } from "@/lib/app-url";
import { AnnouncementBar, SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { SmartChatbot } from "@/components/SmartChatbot";
import "./globals.css";

/**
 * Self-hosted via the geist package (next/font/local). The package variable for
 * the sans face is `--font-geist-sans`; the design tokens still read `--font-body`.
 */
const fontVars = {
  "--font-body": "var(--font-geist-sans)",
} as React.CSSProperties;

export const metadata: Metadata = {
  metadataBase: new URL(appUrl()),
  title: {
    default: "Smart Laybuy — NZ gadget layby from $20/week",
    template: "%s · Smart Laybuy",
  },
  description:
    "Kiwi-owned layby for phones, TVs, laptops and more. From $20/week, or buy now at the full listed price. NZ-wide shipping.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en-NZ" className={`${GeistSans.variable} ${GeistMono.variable} h-full antialiased`} style={fontVars}>
      <body className={`${GeistSans.className} flex min-h-full flex-col`}>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <MotionProvider>
          <CartProvider>
            <AnnouncementBar />
            <SiteHeader />
            <main id="main" className="flex-1">
              {children}
            </main>
            <SiteFooter />
            <SmartChatbot />
          </CartProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
