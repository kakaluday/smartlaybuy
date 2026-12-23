import type { Metadata } from "next";
import { CheckoutClient, type LaybuyCheckoutSession } from "@/components/CheckoutClient";
import { missingLaybuyProfileFields } from "@/lib/laybuy-profile";
import { prisma } from "@/lib/db";
import { getSessionUserId } from "@/lib/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Cart",
  description:
    "Laybuy from $20/week, or buy now at the full listed price. NZ-wide shipping.",
};

async function loadLaybuySession(): Promise<LaybuyCheckoutSession> {
  const userId = await getSessionUserId();
  if (!userId) return { signedIn: false };
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        name: true,
        email: true,
        dateOfBirth: true,
        address: true,
        deliveryAddress: true,
        mobilePhone: true,
        idType: true,
        idNumber: true,
      },
    });
    if (!user) return { signedIn: false };
    const missingFields = missingLaybuyProfileFields(user);
    return {
      signedIn: true,
      name: user.name,
      email: user.email,
      profileComplete: missingFields.length === 0,
      missingFields,
    };
  } catch {
    return { signedIn: false };
  }
}

export default async function CartPage({
  searchParams,
}: {
  searchParams: Promise<{ buy?: string }>;
}) {
  const params = await searchParams;
  const laybuySession = await loadLaybuySession();
  return (
    <div className="page-wrap">
      <p className="page-kicker">Checkout</p>
      <h1>Your Smart Laybuy</h1>
      <p className="page-lead">
        Laybuy: choose a weekly amount. Or buy now at the full listed price. $15 NZ-wide shipping.
      </p>

      <div className="mt-8">
        <CheckoutClient buyNow={params.buy === "1"} laybuySession={laybuySession} />
      </div>
    </div>
  );
}
