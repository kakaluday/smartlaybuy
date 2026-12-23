import { z } from "zod";

export const ORDER_NUMBER = /^SLB-[A-Z0-9]+$/i;
export const INTENT_ID = /^int_[a-z0-9]+$/i;

export const CheckoutSyncBody = z
  .object({
    orderNumber: z.string().trim().regex(ORDER_NUMBER).optional(),
    intentId: z.string().trim().regex(INTENT_ID).optional(),
  })
  .refine((value) => Boolean(value.orderNumber || value.intentId), {
    message: "Provide an order number or PaymentIntent id",
  });

export function publicCheckoutSyncResult(result: {
  ok: boolean;
  alreadyProcessed?: boolean;
  paidOff?: boolean;
  reason?: string;
}) {
  if (!result.ok) {
    return { ok: false as const, reason: result.reason || "sync_failed" };
  }
  return {
    ok: true as const,
    alreadyProcessed: Boolean(result.alreadyProcessed),
    paidOff: Boolean(result.paidOff),
  };
}
