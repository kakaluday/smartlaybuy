import { createHash } from "crypto";
import { canonicalJson } from "@/lib/canonical-json";

/** SHA-256 hex over canonical snapshot JSON plus the stored agreement HTML. */
export function hashAgreementContent(snapshot: unknown, agreementHtml: string) {
  return createHash("sha256").update(canonicalJson(snapshot), "utf8").update("\n", "utf8").update(agreementHtml, "utf8").digest("hex");
}

export function shortHash(hash: string, length = 12) {
  return hash.slice(0, length);
}
