import type { Metadata } from "next";
import { Fraunces, Geist } from "next/font/google";
import { AnnouncementBar, SiteFooter, SiteHeader } from "@/components/SiteChrome";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Smart Laybuy — NZ gadget layby from $20/week",
    template: "%s · Smart Laybuy",
  },
  description:
    "Buy phones, TVs, laptops and more on FlexiLaybuy. From $20/week, no credit check, ships when paid. Secure checkout with Airwallex.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en-NZ" className={`${geistSans.variable} ${fraunces.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <AnnouncementBar />
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
