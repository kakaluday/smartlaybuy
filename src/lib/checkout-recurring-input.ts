import { z } from "zod";
import { MAX_LINE_QTY, MAX_LINES, MAX_SLUG_LENGTH } from "@/lib/cart-pricing";
import { WEEKLY_AMOUNT_CENTS, WEEKLY_AMOUNT_COPY } from "@/lib/money";

const weeklyLiterals = WEEKLY_AMOUNT_CENTS.map((cents) => z.literal(cents));

export const RecurringCheckoutBody = z.object({
  email: z.string().email().optional(),
  name: z.string().min(2).max(120).optional(),
  weeklyCents: z.union([weeklyLiterals[0], weeklyLiterals[1], ...weeklyLiterals.slice(2)]),
  termsAccepted: z.literal(true, { message: "You must accept the Terms and Privacy Policy to start laybuy." }),
  items: z
    .array(
      z.object({
        slug: z.string().trim().min(1).max(MAX_SLUG_LENGTH),
        qty: z.number().int().positive().max(MAX_LINE_QTY),
      }),
    )
    .min(1)
    .max(MAX_LINES),
});

export function recurringCheckoutValidationError(error: z.ZodError) {
  const issue = error.issues[0];
  const path = issue?.path ?? [];
  if (path.includes("qty")) return `Quantity must be a whole number from 1 to ${MAX_LINE_QTY}.`;
  if (path.includes("slug")) return "Each cart item needs a product slug.";
  if (path.includes("email")) return "Enter a valid email address.";
  if (path.includes("name")) return "Enter your name.";
  if (path.includes("weeklyCents")) return `Choose a weekly amount of ${WEEKLY_AMOUNT_COPY}.`;
  if (path.includes("termsAccepted")) return "You must accept the Terms and Privacy Policy to start laybuy.";
  if (path.includes("items") && issue?.code === "too_big") {
    return `You can check out at most ${MAX_LINES} products at once.`;
  }
  if (path.includes("items")) return "Your cart is empty.";
  return issue?.message || "Check your details and try again.";
}
