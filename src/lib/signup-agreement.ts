import { appPath } from "@/lib/app-url";
import type { ContractParty } from "@/lib/contract-template";
import { getSupplierDetails } from "@/lib/supplier";

export function signupAgreementPdfFilename(agreementNumber: string) {
  const safe = agreementNumber.replace(/[^A-Za-z0-9._-]/g, "");
  return `Smartlaybuy-Agreement-${safe || "agreement"}.pdf`;
}

export function partyFromSignupAgreement(agreement: {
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
}): ContractParty {
  return {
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
  };
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function buildSignupWelcomeEmail(opts: {
  customerName: string;
  agreementNumber: string;
}) {
  const supplier = getSupplierDetails();
  const filename = signupAgreementPdfFilename(opts.agreementNumber);
  const agreementUrl = appPath(`/account/agreement/${encodeURIComponent(opts.agreementNumber)}`);
  const subject = `Your Smartlaybuy Agreement ${opts.agreementNumber} — Smart Laybuy`;
  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;color:#12151c;font-size:15px;line-height:1.5;max-width:560px;">
      <p>Kia ora ${escapeHtml(opts.customerName)},</p>
      <p>Welcome to Smart Laybuy. Your account is ready.</p>
      <p>Your Smartlaybuy Sale Agreement <strong>${escapeHtml(opts.agreementNumber)}</strong> is attached as a PDF (<strong>${escapeHtml(filename)}</strong>). Please keep it for your records. It includes your right-to-cancel notice under the Fair Trading Act and our Terms of Trade.</p>
      <p style="margin:24px 0;">
        <a href="${escapeHtml(agreementUrl)}" style="display:inline-block;background:#0f6b4c;color:#ffffff;padding:10px 18px;border-radius:999px;text-decoration:none;font-weight:700;">View your agreement online</a>
      </p>
      <p style="margin-top:28px;color:#5c6573;font-size:13px;line-height:1.45;">
        ${escapeHtml(supplier.tradingAs)} (${escapeHtml(supplier.legalName)})<br/>
        ${escapeHtml(supplier.streetAddress)}<br/>
        Phone: ${escapeHtml(supplier.phone)} · New orders: ${escapeHtml(supplier.salesEmail)} · Post-sales: ${escapeHtml(supplier.email)} · Web: ${escapeHtml(supplier.web)}<br/>
        <span style="white-space:nowrap;">GST: ${escapeHtml(supplier.gst)}</span>
      </p>
    </div>
  `;
  return { subject, html, filename, agreementUrl };
}
