export type SupplierDetails = {
  tradingAs: string;
  legalName: string;
  streetAddress: string;
  phone: string;
  email: string;
  salesEmail: string;
  web: string;
  gst: string;
};

export const DEFAULT_SUPPLIER_STREET_ADDRESS = "1 Hobson Street, Auckland CBD, 1010";
export const SUPPLIER_GST = "110-642-156";

/** Configurable supplier identity for FTA layby disclosures. Env may override the street address. */
export function getSupplierDetails(): SupplierDetails {
  const street = process.env.SUPPLIER_STREET_ADDRESS?.trim() || DEFAULT_SUPPLIER_STREET_ADDRESS;
  return {
    tradingAs: "Smart Laybuy",
    legalName: "Smart Layby Limited",
    streetAddress: street,
    phone: "09 889 8537",
    email: "contact@smartlaybuy.com",
    salesEmail: "sales@smartlaybuy.com",
    web: "www.smartlaybuy.com",
    gst: SUPPLIER_GST,
  };
}

export function supplierAddressLine(supplier = getSupplierDetails()) {
  return supplier.streetAddress;
}
