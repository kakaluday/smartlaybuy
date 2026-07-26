import { FALLBACK_ANSWER, KNOWLEDGE, type KnowledgeEntry } from "@/lib/chatbot-knowledge";

export type ChatProductHit = {
  name: string;
  slug: string;
  weeklyFrom: string;
  href: string;
};

export type ChatReply = {
  reply: string;
  matchedId: string | null;
  products?: ChatProductHit[];
  suggestions?: string[];
};

const PRODUCT_HINTS =
  /\b(find|show|search|looking for|recommend|suggest|browse|shop|buy|want|need|phone|phones|iphone|samsung|tv|tvs|laptop|laptops|macbook|audio|headphones|gaming|console|ps5|xbox|appliance|fridge|furniture|product|products|gadget|gadgets)\b/i;

function normalize(text: string) {
  return text
    .toLowerCase()
    .replace(/[^\w\s$]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function scoreEntry(message: string, entry: KnowledgeEntry): number {
  const text = normalize(message);
  let score = 0;

  for (const keyword of entry.keywords) {
    const k = keyword.toLowerCase();
    if (k.includes(" ")) {
      if (text.includes(k)) score += 4;
    } else {
      const re = new RegExp(`\\b${k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
      if (re.test(text)) score += 2;
    }
  }

  const titleWords = normalize(entry.title).split(" ").filter((w) => w.length > 3);
  for (const w of titleWords) {
    if (text.includes(w)) score += 1;
  }

  return score;
}

export function wantsProductHelp(message: string): boolean {
  return PRODUCT_HINTS.test(message);
}

export function extractSearchQuery(message: string): string {
  return message
    .replace(
      /\b(can you|could you|please|find|show|me|some|any|looking for|recommend|suggest|browse|shop|buy|want|need|a|an|the|products?|gadgets?)\b/gi,
      " ",
    )
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
}

export function matchKnowledge(message: string): { entry: KnowledgeEntry; score: number } | null {
  let best: { entry: KnowledgeEntry; score: number } | null = null;

  for (const entry of KNOWLEDGE) {
    const score = scoreEntry(message, entry);
    if (!best || score > best.score) best = { entry, score };
  }

  if (!best || best.score < 2) return null;
  return best;
}

export function buildReply(
  message: string,
  products?: ChatProductHit[],
): ChatReply {
  const trimmed = message.trim();
  if (!trimmed) {
    return {
      reply: "Ask me anything about Smart Laybuy — payments, delivery, credit checks, or finding a gadget.",
      matchedId: null,
      suggestions: ["How does Smart Laybuy work?", "Do you run a credit check?", "How does delivery work?"],
    };
  }

  if (products && products.length > 0) {
    const lines = products.map((p) => `• ${p.name} — from ${p.weeklyFrom}/wk → ${p.href}`);
    return {
      reply: `Here are a few options that match what you’re after:\n\n${lines.join("\n")}\n\nTap a product to view it, or ask about how laybuy, delivery, or payments work.`,
      matchedId: "products",
      products,
      suggestions: ["How does Smart Laybuy work?", "Do you run a credit check?"],
    };
  }

  const match = matchKnowledge(trimmed);
  if (match) {
    return {
      reply: match.entry.answer,
      matchedId: match.entry.id,
      suggestions:
        match.entry.id === "contact"
          ? ["How does Smart Laybuy work?", "What happens if I miss a payment?"]
          : ["How can I contact you?", "How does delivery work?"],
    };
  }

  if (wantsProductHelp(trimmed)) {
    return {
      reply:
        "I couldn’t find matching products for that. Try browsing /shop, or tell me a category like phones, TVs, laptops, audio, or gaming.",
      matchedId: null,
      suggestions: ["Show me phones", "Show me TVs", "How does Smart Laybuy work?"],
    };
  }

  return {
    reply: FALLBACK_ANSWER,
    matchedId: null,
    suggestions: ["How does Smart Laybuy work?", "How can I contact you?", "Show me phones"],
  };
}
