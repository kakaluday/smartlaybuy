export type ChatSuggestion = { label: string; message: string };

export type KnowledgeEntry = {
  id: string;
  title: string;
  keywords: string[];
  answer: string;
};

export const CHAT_SUGGESTIONS: ChatSuggestion[] = [
  { label: "How laybuy works", message: "How does Smart Laybuy work?" },
  { label: "Credit check?", message: "Do you run a credit check?" },
  { label: "Delivery", message: "How does delivery work?" },
  { label: "Missed payment", message: "What happens if I miss a payment?" },
  { label: "Contact", message: "How can I contact you?" },
];

export const KNOWLEDGE: KnowledgeEntry[] = [
  {
    id: "how-it-works",
    title: "How Smart Laybuy works",
    keywords: [
      "how",
      "work",
      "works",
      "laybuy",
      "layby",
      "smartlaybuy",
      "process",
      "start",
      "explain",
      "what is",
    ],
    answer:
      "Pick a product, create your Smart Laybuy Limited account, choose a weekly amount from $20, and pay securely with Airwallex. Once the full price is paid, delivery is approved and we ship to your door.\n\nThe total price never changes — no interest, no credit check. You can cancel before delivery (a fee may apply under our Terms).",
  },
  {
    id: "credit-check",
    title: "Credit check",
    keywords: ["credit", "check", "score", "finance", "loan", "bnpl", "approval"],
    answer:
      "No credit check. Smartlaybuy is genuine layby — not buy-now-pay-later credit. We do not run a credit check.",
  },
  {
    id: "delivery",
    title: "Delivery",
    keywords: ["deliver", "delivery", "ship", "shipping", "tracking", "when do i get", "arrive", "postage"],
    answer:
      "Once you have paid the product off in full and the final payment has cleared, delivery is approved. You’ll get confirmation and tracking so you can follow the order to your door. NZ delivery applies as set out at checkout and in your agreement.",
  },
  {
    id: "order",
    title: "Placing an order",
    keywords: ["order", "buy", "purchase", "place", "signup", "sign up", "account", "start"],
    answer:
      "Browse the shop, open a product, and start Smartlaybuy. New customers should create an account first — we’ll email your agreement. Then choose your weekly amount and complete payment setup.",
  },
  {
    id: "faster-slower",
    title: "Pay faster or slower",
    keywords: ["faster", "sooner", "asap", "increase", "decrease", "weekly", "change payment", "pay off"],
    answer:
      "Want delivery sooner? Increase your weekly payments. Need more time? Decrease them (subject to our $20 minimum).\n\nEmail info@smartlaybuy.com or call 09 889 8537. The total price never changes — only how long it takes to pay it off.",
  },
  {
    id: "payments",
    title: "When payments come out",
    keywords: ["payment", "payments", "when", "schedule", "airwallex", "debit", "charged", "week"],
    answer:
      "Payments are processed securely via Airwallex on the schedule you choose (typically weekly). Contact us if you need to change your payment day where possible.",
  },
  {
    id: "missed",
    title: "Missed payment",
    keywords: ["miss", "missed", "late", "default", "skip", "struggling", "can't pay", "cannot pay"],
    answer:
      "If you miss a payment, your layby term is extended to cover that instalment. Your total amount payable does not increase, and we do not charge default fees for a missed instalment. Please contact us early if you’re struggling so we can help.",
  },
  {
    id: "update-details",
    title: "Update contract details",
    keywords: ["update", "change", "address", "details", "contract", "agreement", "phone number", "email"],
    answer:
      "Email info@smartlaybuy.com with your name, agreement number (if you have it), and the details to update. Our team at Smart Laybuy Limited will assist you.",
  },
  {
    id: "broken",
    title: "Product issues",
    keywords: ["break", "broken", "faulty", "warranty", "damage", "defect", "guarantee"],
    answer:
      "Contact us ASAP at info@smartlaybuy.com. Your rights under the Consumer Guarantees Act still apply, and manufacturer warranties are passed on where available. See also our Terms and Conditions of Sale.",
  },
  {
    id: "complaint",
    title: "Complaints",
    keywords: ["complaint", "complain", "unhappy", "dispute", "issue"],
    answer:
      "Email info@smartlaybuy.com or call 09 889 8537. Include your name, contact details, agreement or order reference, and a clear description of the issue. We’ll respond as soon as we can.",
  },
  {
    id: "contact",
    title: "Contact",
    keywords: ["contact", "phone", "email", "call", "help", "support", "speak", "human", "team"],
    answer:
      "Happy to connect you with the team:\n• Email: info@smartlaybuy.com\n• Phone: 09 889 8537\n• Contact form: /contact\n• Full FAQ: /help",
  },
  {
    id: "minimum",
    title: "Minimum weekly amount",
    keywords: ["minimum", "$20", "20", "from", "cheap", "afford"],
    answer:
      "Weekly Smartlaybuy starts from $20. You choose an amount that suits you (from $20 up), and once the full product price is paid, we ship.",
  },
  {
    id: "interest",
    title: "Interest and fees",
    keywords: ["interest", "fee", "fees", "cost", "extra", "hidden", "charge"],
    answer:
      "What you see is what you get — the total price never changes. There are no interest charges. A cancellation fee may apply if you cancel before delivery, as set out in our Terms.",
  },
  {
    id: "cancel",
    title: "Cancellation",
    keywords: ["cancel", "cancellation", "refund", "stop"],
    answer:
      "You can cancel at any time before delivery of the product. A cancellation fee may apply under our Terms where allowed. Email info@smartlaybuy.com and we’ll guide you through it.",
  },
];

export const FALLBACK_ANSWER =
  "I’m not 100% sure on that one. Try our FAQ at /help, or contact Smart Laybuy Limited:\n• info@smartlaybuy.com\n• 09 889 8537\n• /contact";
