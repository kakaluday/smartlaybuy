/**
 * Buy Now orders reuse LaybuyContract with no schema change:
 * weeklyCents === totalCents, nextChargeAt stays null, and weekly charging is skipped.
 * Laybuy checkout still requires weeklyCents < totalCents, so existing plans stay distinct.
 */
export function isBuyNowContract(contract: { weeklyCents: number; totalCents: number }) {
  return contract.totalCents > 0 && contract.weeklyCents >= contract.totalCents;
}
