import "server-only";
import fs from "fs";
import path from "path";
import { WEEKLY_PAY_AMOUNTS, type WeeklyPayAmount } from "@/lib/airwallex";

export type PaymentLinkRecord = {
  weeklyDollars: WeeklyPayAmount;
  amount: number;
  currency: string;
  id: string;
  url: string;
  title: string;
  reusable: boolean;
  createdAt: string;
  env: string;
};

export type PaymentLinksFile = {
  updatedAt: string;
  env: string;
  links: PaymentLinkRecord[];
};

export function paymentLinksPath() {
  return path.join(process.cwd(), "data", "payment-links.json");
}

export function loadPaymentLinks(): PaymentLinksFile | null {
  const file = paymentLinksPath();
  if (!fs.existsSync(file)) return null;
  try {
    return JSON.parse(fs.readFileSync(file, "utf8")) as PaymentLinksFile;
  } catch {
    return null;
  }
}

export function getPaymentLinkUrl(weeklyDollars: number): string | null {
  const fromEnv = process.env[`AIRWALLEX_PAY_LINK_${weeklyDollars}`];
  if (fromEnv) return fromEnv;

  const file = loadPaymentLinks();
  const hit = file?.links.find((l) => l.weeklyDollars === weeklyDollars);
  return hit?.url ?? null;
}

export function getAllPaymentLinkUrls(): Partial<Record<WeeklyPayAmount, string>> {
  const out: Partial<Record<WeeklyPayAmount, string>> = {};
  for (const a of WEEKLY_PAY_AMOUNTS) {
    const url = getPaymentLinkUrl(a);
    if (url) out[a] = url;
  }
  return out;
}

export { WEEKLY_PAY_AMOUNTS };
export type { WeeklyPayAmount };
