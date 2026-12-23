import { buildContractHtml } from "@/lib/contract-template";

export type CustomerAgreementHtmlSource = {
  agreementNumber: string;
  createdAt: Date;
  customerName: string;
  customerEmail: string;
  dateOfBirth: string;
  address: string;
  deliveryAddress: string;
  homePhone: string;
  mobilePhone: string;
  idType: string;
  idNumber: string;
  contractHtml: string;
};

/** Full signup snapshots are ~20k chars and include a closed HTML document. */
export function isCompleteContractHtml(html: string | null | undefined) {
  const value = (html ?? "").trim();
  if (value.length < 500) return false;
  if (/<style[\s>]/i.test(value) && !/<\/style>/i.test(value)) return false;
  return /<\/body>/i.test(value) && /<\/html>/i.test(value);
}

/**
 * Use the stored snapshot when it is intact.
 * Rows truncated by VARCHAR(191) cannot be restored, so rebuild from the saved party fields.
 * Rebuilt HTML uses the current template; it is a display fallback, not a rewrite of history.
 */
export function resolveCustomerAgreementHtml(agreement: CustomerAgreementHtmlSource) {
  if (isCompleteContractHtml(agreement.contractHtml)) {
    return { html: agreement.contractHtml, rebuilt: false };
  }

  return {
    html: buildContractHtml({
      agreementNumber: agreement.agreementNumber,
      signedAt: agreement.createdAt,
      customerName: agreement.customerName,
      customerEmail: agreement.customerEmail,
      dateOfBirth: agreement.dateOfBirth,
      address: agreement.address,
      deliveryAddress: agreement.deliveryAddress,
      homePhone: agreement.homePhone,
      mobilePhone: agreement.mobilePhone,
      idType: agreement.idType,
      idNumber: agreement.idNumber,
    }),
    rebuilt: true,
  };
}
