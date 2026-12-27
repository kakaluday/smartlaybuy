import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { sanitizePublicProductText } from "@/lib/sanitize-chrisco-wording";
import { canonicalStoredSlug } from "@/lib/slug";
import { money, weeklyOptionsFor } from "@/lib/money";
import {
  buildReply,
  extractSearchQuery,
  wantsProductHelp,
  type ChatProductHit,
} from "@/lib/chatbot";

export const runtime = "nodejs";

type Body = {
  message?: string;
};

export async function POST(req: Request) {
  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const message = typeof body.message === "string" ? body.message.slice(0, 500) : "";
  if (!message.trim()) {
    return NextResponse.json(buildReply(""));
  }

  let products: ChatProductHit[] | undefined;

  if (wantsProductHelp(message)) {
    const q = extractSearchQuery(message) || message;
    const tokens = q
      .toLowerCase()
      .split(/\s+/)
      .filter((t) => t.length > 1)
      .slice(0, 5);

    const categoryMap: Record<string, string> = {
      phone: "phones",
      phones: "phones",
      iphone: "phones",
      samsung: "phones",
      tv: "tvs",
      tvs: "tvs",
      television: "tvs",
      laptop: "laptops",
      laptops: "laptops",
      macbook: "laptops",
      audio: "audio",
      headphone: "audio",
      headphones: "audio",
      gaming: "gaming",
      console: "gaming",
      ps5: "gaming",
      xbox: "gaming",
      appliance: "appliances",
      appliances: "appliances",
      fridge: "appliances",
      furniture: "furniture",
    };

    const categorySlug = tokens.map((t) => categoryMap[t]).find(Boolean);

    const rows = await prisma.product.findMany({
      where: {
        active: true,
        ...(categorySlug
          ? { category: { slug: categorySlug } }
          : tokens.length
            ? {
                OR: tokens.flatMap((t) => [
                  { name: { contains: t } },
                  { brand: { contains: t } },
                  { description: { contains: t } },
                ]),
              }
            : {}),
      },
      orderBy: [{ bestSeller: "desc" }, { reviews: "desc" }],
      take: 4,
      select: { name: true, slug: true, brand: true, priceCents: true },
    });

    if (rows.length) {
      products = rows.map((p) => {
        const weekly = weeklyOptionsFor(p.priceCents)[0];
        const slug = canonicalStoredSlug(p.brand, p.slug);
        const sanitized = sanitizePublicProductText(p);
        return {
          name: sanitized.name,
          slug,
          weeklyFrom: weekly ? money(weekly.weeklyCents) : money(2000),
          href: `/product/${slug}`,
        };
      });
    }
  }

  return NextResponse.json(buildReply(message, products));
}
