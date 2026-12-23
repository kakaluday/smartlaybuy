import { nzDate } from "@/lib/nz-time";
import { getSupplierDetails } from "@/lib/supplier";
import { TERMS_VERSION } from "@/lib/terms";

export type ContractParty = {
  agreementNumber: string;
  signedAt: Date;
  customerName: string;
  customerEmail: string;
  dateOfBirth: string;
  address: string;
  deliveryAddress: string;
  homePhone: string;
  mobilePhone: string;
  idType: string;
  idNumber: string;
  /** Product fields — filled later at checkout; placeholders at signup */
  productName?: string;
  productDescription?: string;
  colour?: string;
  size?: string;
  priceInclGst?: string;
  promotion?: string;
  instalmentStart?: string;
  minAmountPerPayment?: string;
  numPayments?: string;
  paymentFrequency?: string;
  planId?: string;
  deliveryNote?: string;
  consultantName?: string;
};

function supplier() {
  return getSupplierDetails();
}

function esc(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function fmtDate(d: Date) {
  return nzDate(d);
}

/**
 * Smartlaybuy sale agreement (FTA cooling-off + layby notices + Terms and Conditions of Sale).
 * Terms text follows the supplier Terms document provided for Smart Laybuy.
 * Have a NZ lawyer review before production use.
 */

export function buildTermsHtml(): string {
  return `
  <h2>Terms and Conditions of Sale</h2>
  <p><strong>1. DEFINITIONS</strong><br/>
  In these Terms: “Agreement” means any agreement for the provision of goods by the Supplier to the Customer; “CGA” means the Consumer Guarantees Act 1993 as amended; “Consumer” is a person who acquires the goods, other than a person who acquires the goods for the purpose of resupplying them in trade or using them in the course of a process of production or manufacture; “Customer” means the person named on the first page of this Agreement; “Delivery Address” means the delivery address specified on the front page of the Agreement; “FTA” means the Fair Trading Act 1986, as amended; “Goods” means the goods supplied, or to be supplied, by the Supplier to the Customer; “GST” means tax imposed on the supply of goods and services under the Goods and Services Tax Act 1985, as amended; “layby sale agreement” is defined in the FTA; “PPSA” means the Personal Property Securities Act 1999, as amended; “Privacy Act” means the Privacy Act 2020, as amended; “Supplier” means ${esc(supplier().legalName)}; “Terms” means these Terms and Conditions of Sale; and “Unsolicited Direct Sale” means a sale for the supply of goods between a supplier and a consumer made as a result of negotiations at a place other than the Supplier’s place of business (including at a consumer’s home or workplace or by telephone) where the price paid or payable is more than $100 or cannot be ascertained at the time of supply.</p>
  <p class="muted">Terms version ${esc(TERMS_VERSION)}.</p>
  <p class="muted">${esc(supplier().tradingAs)} (${esc(supplier().legalName)}) · ${esc(supplier().streetAddress)} · <span class="gst">GST: ${esc(supplier().gst)}</span></p>

  <p><strong>2. TERMS</strong><br/>
  2.1 The Terms apply exclusively to each Agreement and cannot be varied or replaced by any other terms except in writing signed by the Supplier.<br/>
  2.2 The Terms continue to apply to each Agreement until they are replaced by the Supplier.</p>

  <p><strong>3. CANCELLATION</strong><br/>
  3.1 If the Customer is a consumer: (a) the Customer may cancel the Agreement by written notice to the Supplier within 7 days (or 5 working days, whichever is longer) after a copy of this Agreement is provided to the Customer, in which case the Supplier will immediately repay to the Customer all amounts paid to the Supplier under the Agreement; (b) the Customer may cancel the Agreement at any time before taking possession of the goods, by giving notice to the Supplier in any way that shows the intention of the Customer to cancel or withdraw from the Agreement and clause 3.3 will apply.<br/>
  3.2 The Supplier may cancel the Agreement if: (a) the Customer has breached a material term of the Agreement, and clause 3.3 will apply; or (b) owing to circumstances beyond the control of the Supplier, the goods are no longer available and no satisfactory substitute goods can be reasonably obtained, and clause 3.6 will apply; or (c) the Supplier has ceased trading (other than as a result of receivership, liquidation or voluntary administration) and clause 3.6 will apply.<br/>
  3.3 The Customer may be charged a cancellation fee if the Supplier has not breached the Agreement and the Customer cancels in accordance with clause 3.1(b), or the Supplier cancels in accordance with clause 3.2(a).<br/>
  3.4 Upon cancellation of the Agreement in accordance with clause 3.1(b) or 3.2(a): (a) the Supplier will immediately repay to the Customer all amounts paid to the Supplier under the Agreement, less any cancellation fee; and (b) if the amounts to be repaid are insufficient to cover the cancellation fee, the Supplier may pursue the Customer for the balance of the cancellation fee.<br/>
  3.5 The cancellation fee referred to in clause 3.3 will be an amount equal to the reasonable costs incurred by the Supplier arising from the Agreement and its cancellation and may include, for example, loss in value of the goods, costs incurred in storing and insuring the goods, administration costs, credit card and banking costs, and selling costs.<br/>
  3.6 If this Agreement is cancelled in accordance with clauses 3.1(a), 3.2(b), 3.2(c), 4.2 or 13.1, the Customer will be entitled to a refund of all amounts paid under the Agreement to the Supplier.</p>

  <p><strong>4. SUSPENSION</strong><br/>
  4.1 If the Supplier is unable to supply the goods, it may suspend the Agreement at any time by written notice to the Customer.<br/>
  4.2 If the Customer receives notice of suspension in accordance with clause 4.1, the Customer may cancel the Agreement by giving written notice to the Supplier at any time before the Supplier notifies the Customer that the suspension has ceased, and clause 3.6 will apply.</p>

  <p><strong>5. PRICE</strong><br/>
  5.1 The total price of the goods is set out on the first page of the Agreement (or confirmed on the Smartlaybuy order). The price includes GST.</p>

  <p><strong>6. PAYMENT</strong><br/>
  6.1 Unless otherwise agreed in writing, the Customer must pay for the goods in full before delivery of the goods.<br/>
  6.2 Payments must be made in accordance with the frequency and dates of the Smartlaybuy (layby) payment plan chosen by the Customer and confirmed in the Agreement or at checkout. Payments must clear before goods are released for delivery.<br/>
  6.3 Payments are processed via Airwallex (or other payment provider nominated by the Supplier).<br/>
  6.4 The time for payment is of the essence.</p>

  <p><strong>7. PASSING OF PROPERTY</strong><br/>
  7.1 Until the Supplier receives full payment in cleared funds for the goods supplied by it to the Customer, as well as all other amounts owing to the Supplier by the Customer: (a) title and property in the goods remain with the Supplier; (b) the Supplier will continue to hold the goods; (c) the Customer must not purport to sell, encumber or dispose of the goods; and (d) the Customer acknowledges that the Supplier has a security interest (as defined in the PPSA) in the goods until the goods are paid for in full and delivered.</p>

  <p><strong>8. RISK AND INSURANCE</strong><br/>
  8.1 Risk in the goods and all insurance responsibility for theft, damage or otherwise will pass to the Customer immediately on the earlier of the goods being delivered to the Delivery Address or the Customer taking possession of the goods.<br/>
  8.2 The Customer assumes all risk and liability for loss, damage or injury to persons or to property of the Customer, or third parties, arising out of the use, installation or possession of any of the goods.</p>

  <p><strong>9. DELIVERY</strong><br/>
  9.1 Any period or date for delivery of goods stated by the Supplier is an estimate only and not a contractual commitment. The Supplier will not be liable for any loss or damage suffered by the Customer for failure to meet any estimated delivery date.<br/>
  9.2 The Customer is responsible for ensuring the Delivery Address is correct and that the person who receives the goods at the Delivery Address is aged over 18 and entitled to accept delivery. The Supplier’s delivery record or a courier tracking confirmation is prima facie proof of delivery.<br/>
  9.3 Subject to clause 9.4, the Supplier will arrange for delivery of the goods to the Delivery Address, and the Supplier may choose the method of delivery.<br/>
  9.4 If the Supplier arranges for delivery of goods by a manufacturer or other third party, the Customer will be subject to that manufacturer’s or third party’s terms and conditions of delivery.<br/>
  9.5 Unless otherwise stated, the Customer is responsible for all costs associated with delivery of the goods, including freight and insurance, as communicated at checkout or in the Agreement.<br/>
  9.6 The Supplier may make part delivery of goods ordered and invoice the Customer for that part delivery.<br/>
  9.7 The Customer indemnifies the Supplier against any loss or damage suffered by the Supplier as a result of delivery, except where the Customer is a consumer and the Supplier has not used due care and skill.<br/>
  9.8 If the Supplier attempts to deliver the goods and delivery cannot be completed for any reason (other than the Supplier’s fault), the Customer is liable for the cost of redelivery and any reasonable storage charges incurred by the Supplier.<br/>
  9.9 If it is agreed that the Customer will collect the goods, the Customer must collect the goods within 7 days of being advised that the goods are available for collection. If the Customer fails to do so, the Supplier may charge reasonable storage charges and/or cancel the Agreement in accordance with clause 3.2(a).<br/>
  9.10 The Customer is responsible for ensuring that the Delivery Address is accessible for delivery.<br/>
  9.11 The Customer is responsible for the assembly and installation of the goods unless otherwise agreed in writing with the Supplier.</p>

  <p><strong>10. RETURNS</strong><br/>
  10.1 The Customer must inspect the goods immediately on the earlier of delivery or taking possession of the goods.<br/>
  10.2 Subject to the Customer’s rights under the CGA and FTA, the Supplier will not be liable for any claim unless the Customer notifies the Supplier by email to ${esc(supplier().email)} with full details of the claim within 7 days of the matters giving rise to the claim becoming apparent.<br/>
  10.3 To return goods: (a) the Customer must first obtain a returns authorisation from the Supplier; (b) goods should be returned in their original condition and packaging where practicable; (c) the Customer is responsible for the cost of return freight unless the Supplier is liable for the return (for example, where goods are faulty); and (d) the Customer is responsible for loss or damage to the goods in transit until received by the Supplier.<br/>
  10.4 The Supplier may refuse to accept return of goods that: (a) were specially ordered or custom-made for the Customer; (b) are no longer stocked or have been discontinued; (c) have been altered, used, misused, or damaged by the Customer’s negligence; or (d) are not in their original condition and packaging (where that is reasonably required).</p>

  <p><strong>11. WARRANTY</strong><br/>
  11.1 The Supplier warrants, for a period of 3 months from the earlier of delivery or the Customer taking possession of the goods, that the goods are free from substantive defects in workmanship and materials.<br/>
  11.2 Except as specifically stated in these Terms, and to the extent permitted by law, all other warranties (whether express or implied) are excluded.<br/>
  11.3 For goods not manufactured by the Supplier, the Supplier will, where available, pass on to the Customer the benefit of any manufacturer’s warranty.</p>

  <p><strong>12. LIABILITY</strong><br/>
  12.1 To the extent permitted by law, the Supplier’s liability for any claim relating to the goods or the Agreement is limited, at the Supplier’s option, to: (a) repair of the goods; (b) replacement of the goods or supply of equivalent goods; or (c) refund of the price paid for the goods.<br/>
  12.2 The Supplier’s aggregate liability under or in connection with the Agreement is limited to the price paid by the Customer for the relevant goods.<br/>
  12.3 To the extent permitted by law, the Supplier is not liable for any indirect, consequential, special or incidental loss or damage (including loss of profits, revenue, data or business opportunity).<br/>
  12.4 Nothing in these Terms excludes, restricts or modifies any right or remedy, or any guarantee, warranty or other term or condition, implied or imposed by the CGA or FTA which cannot lawfully be excluded or limited. Where the Customer is a consumer, the Customer’s rights under the CGA apply in addition to these Terms.<br/>
  12.5 Where the Customer acquires the goods in trade, the parties agree that the CGA does not apply and, to the maximum extent permitted by law, they contract out of sections 9, 12A, 13 and 14(1) of the FTA.</p>

  <p><strong>13. FORCE MAJEURE</strong><br/>
  13.1 The Supplier will not be liable for any failure or delay in performing its obligations under the Agreement to the extent that failure or delay is caused by events beyond the Supplier’s reasonable control (including, without limitation, acts of God, natural disaster, epidemic, war, terrorism, riot, industrial action, failure of suppliers or carriers, or interruption of power or communications). The Supplier may suspend or cancel the Agreement by written notice if such an event occurs, in which case clause 3.6 will apply.</p>

  <p><strong>14. PRIVACY</strong><br/>
  14.1 The Supplier collects, stores and uses personal information about the Customer for the purposes of supplying goods, administering Smartlaybuy accounts and agreements, processing payments, communicating with the Customer, and otherwise performing the Agreement, in accordance with the Privacy Act.<br/>
  14.2 Subject to the Privacy Act, the Supplier may: (a) use personal information for account servicing and, where the Customer has consented or not opted out, for marketing of the Supplier’s products and services; (b) disclose personal information to payment providers, delivery partners, related companies, credit reporters and debt collection agencies where reasonably necessary; and (c) use personal information to assess creditworthiness where permitted by law.<br/>
  14.3 The Customer may request access to, and correction of, personal information held by the Supplier by contacting ${esc(supplier().email)}.</p>

  <p><strong>15. DISPUTES</strong><br/>
  15.1 If a dispute arises in connection with the Agreement, the parties will first engage in good faith discussions to attempt to resolve the dispute before commencing legal proceedings (except where urgent interlocutory relief is sought).</p>

  <p><strong>16. GENERAL</strong><br/>
  16.1 If goods are delivered outside New Zealand, the Customer is responsible for compliance with local laws and for all import duties, taxes and charges.<br/>
  16.2 A failure by the Supplier to enforce any provision of these Terms is not a waiver of that provision or of any other right.<br/>
  16.3 The Supplier may assign or novate its rights and obligations under the Agreement without the Customer’s consent. The Customer may not assign its rights or obligations without the Supplier’s prior written consent.<br/>
  16.4 Nothing in the Agreement transfers any intellectual property rights in the goods or related materials except as expressly provided.<br/>
  16.5 If any provision of these Terms is invalid or unenforceable, it is to be read down or severed to the extent necessary and the remaining provisions continue in full force.<br/>
  16.6 Notices under the Agreement may be given by email or post to the addresses set out in the Agreement (or updated in writing).<br/>
  16.7 These Terms and each Agreement are governed by the laws of New Zealand. The parties agree to the exclusive jurisdiction of the courts of Auckland.</p>
`;
}
export function buildContractHtml(party: ContractParty): string {
  const productName = party.productName ?? "As selected on Smartlaybuy order";
  const productDescription = party.productDescription ?? "As per www.smartlaybuy.com";
  const colour = party.colour ?? "As ordered";
  const size = party.size ?? "As ordered";
  const price = party.priceInclGst ?? "As per selected product";
  const promotion = party.promotion ?? "—";
  const instalment = party.instalmentStart ?? "As agreed at checkout";
  const minPay = party.minAmountPerPayment ?? "From $20.00";
  const numPay = party.numPayments ?? "Until paid in full";
  const freq = party.paymentFrequency ?? "Weekly";
  const planId = party.planId ?? "Smartlaybuy weekly";
  const delivery = party.deliveryNote ?? "Ships when paid in full";
  const consultant = party.consultantName ?? "Online";
  const signed = fmtDate(party.signedAt);

  return `<!DOCTYPE html>
<html lang="en-NZ">
<head>
<meta charset="utf-8" />
<title>Smartlaybuy Agreement ${esc(party.agreementNumber)}</title>
<style>
  body { font-family: Arial, Helvetica, sans-serif; color: #12151c; font-size: 12px; line-height: 1.45; max-width: 800px; margin: 0 auto; padding: 24px; }
  h1 { font-size: 18px; margin: 0 0 8px; }
  h2 { font-size: 14px; margin: 24px 0 8px; border-bottom: 1px solid #ccc; padding-bottom: 4px; }
  table { width: 100%; border-collapse: collapse; margin: 12px 0; }
  th, td { border: 1px solid #bbb; padding: 6px 8px; vertical-align: top; text-align: left; }
  th { background: #f3efe6; width: 28%; }
  .notice { background: #fff8e6; border: 1px solid #e6d399; padding: 10px 12px; margin: 12px 0; }
  .muted { color: #5c6573; font-size: 11px; }
  .gst, .nowrap { white-space: nowrap; }
  ul { padding-left: 18px; }
  .sig { margin-top: 20px; }
</style>
</head>
<body>
  <h1>Smart Laybuy Sale Agreement</h1>
  <p class="muted">Agreement No. <strong>${esc(party.agreementNumber)}</strong> · Signed ${esc(signed)}</p>

  <table>
    <tr>
      <th>Sales Consultant</th>
      <td>${esc(consultant)}</td>
      <th>Customer Number</th>
      <td>${esc(party.agreementNumber)}</td>
    </tr>
    <tr>
      <th>Supplier</th>
      <td colspan="3">
        <strong>${esc(supplier().tradingAs)}</strong> (${esc(supplier().legalName)})<br/>
        ${esc(supplier().streetAddress)}<br/>
        Phone: ${esc(supplier().phone)} · Email: ${esc(supplier().email)} · Web: ${esc(supplier().web)} · <span class="gst">GST: ${esc(supplier().gst)}</span>
      </td>
    </tr>
  </table>

  <div class="notice">
    <strong>NOTICE TO CUSTOMER: STATEMENT OF RIGHT TO CANCEL</strong>
    <p><strong>FAIR TRADING ACT 1986 AND UNINVITED DIRECT SALES — Cooling Off Period:</strong>
    If the price payable under this agreement is more than $100 and relates to a sale made as a result of uninvited negotiations in the customer’s home or workplace or by telephone, it is an uninvited direct sale and the Fair Trading Act gives you a right to cancel this Agreement, without providing any reason, by giving notice of cancellation to the Supplier <strong>within 7 days (or 5 working days, whichever is longer)</strong> after receiving a copy of this Agreement. If you cancel this agreement within that time, the Supplier will repay all the money paid by you to the Supplier under this Agreement.</p>
    <p><strong>FAIR TRADING ACT 1986 AND LAYBY SALES:</strong>
    This Agreement is a layby sale agreement. The Customer may cancel this Agreement at any time before the Customer takes possession of the goods, by giving notice of cancellation to the Supplier. However, a cancellation charge may be imposed if the Customer cancels this Agreement, of an amount equal to the Supplier’s reasonable costs arising directly from the Agreement. Reasonable costs may include, for example, loss in value of the goods, costs incurred in storing and insuring goods, and administration costs. Contact details for ${esc(supplier().tradingAs)} are at the top of this Agreement.</p>
  </div>

  <h2>Customer details</h2>
  <table>
    <tr><th>Name</th><td colspan="3">${esc(party.customerName)}</td></tr>
    <tr><th>Email</th><td>${esc(party.customerEmail)}</td><th>Date of Birth</th><td>${esc(party.dateOfBirth)}</td></tr>
    <tr><th>Address</th><td colspan="3">${esc(party.address)}</td></tr>
    <tr><th>Delivery Address</th><td colspan="3">${esc(party.deliveryAddress)}</td></tr>
    <tr><th>Home Phone</th><td>${esc(party.homePhone || "—")}</td><th>Mobile</th><td>${esc(party.mobilePhone || "—")}</td></tr>
    <tr><th>Identification</th><td>${esc(party.idType || "—")}</td><th>ID Number</th><td class="nowrap">${esc(party.idNumber || "—")}</td></tr>
  </table>

  <h2>Product and pricing details</h2>
  <p class="muted">At account signup, product lines may show placeholders. Final product, price and instalment schedule are confirmed when you start a Smartlaybuy order (and a replacement agreement page will be issued for that order).</p>
  <table>
    <tr><th>Product Name</th><td>${esc(productName)}</td><th>Price (incl. GST)</th><td>${esc(price)}</td></tr>
    <tr><th>Product Description</th><td>${esc(productDescription)}</td><th>Promotion</th><td>${esc(promotion)}</td></tr>
    <tr><th>Colour (indicative)</th><td>${esc(colour)}</td><th>Total Price</th><td>${esc(price)}</td></tr>
    <tr><th>Size / Specs</th><td>${esc(size)}</td><th>Instalment details</th><td>${esc(instalment)}</td></tr>
    <tr><th>Account Number</th><td>${esc(party.agreementNumber)}</td><th>Min amount per payment</th><td>${esc(minPay)}</td></tr>
    <tr><th>Plan ID</th><td>${esc(planId)}</td><th>Number of payments</th><td>${esc(numPay)}</td></tr>
    <tr><th>Delivery</th><td>${esc(delivery)}</td><th>Payment frequency</th><td>${esc(freq)}</td></tr>
  </table>

  <h2>Execution by customer</h2>
  <p>By signing (electronically accepting) this Agreement, the Customer acknowledges and agrees that:</p>
  <ul>
    <li>The Customer has received a copy of this Agreement and the Notice of Cancellation;</li>
    <li>The Terms and Conditions of Sale (Terms) attached apply to the supply of goods to the Customer by the Supplier. The Customer has been provided with the Terms, has read and understood the Terms, and agrees to be bound by the Terms;</li>
    <li>All information in this application is true and correct, and that if there are any changes, the Customer will immediately notify the Supplier;</li>
    <li>The Customer consents to receiving notices, communications and information from the Supplier in electronic form;</li>
    <li>The Customer is at least 18 years of age.</li>
  </ul>
  <div class="sig">
    <p><strong>Name of Customer:</strong> ${esc(party.customerName)}</p>
    <p><strong>Date of Birth:</strong> ${esc(party.dateOfBirth)}</p>
    <p><strong>Electronic acceptance:</strong> Yes — via Smart Laybuy signup</p>
    <p><strong>Date:</strong> ${esc(signed)}</p>
  </div>

  ${buildTermsHtml()}

  <p class="muted" style="margin-top:28px;">This electronic copy was generated by Smart Laybuy on ${esc(signed)}. Keep it for your records. Questions: ${esc(supplier().email)} · ${esc(supplier().phone)}</p>
</body>
</html>`;
}
