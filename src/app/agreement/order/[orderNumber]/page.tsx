import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OrderAgreementView } from "@/components/OrderAgreementView";
import { authorizeOrderAgreement } from "@/lib/agreement-access";

export const dynamic = "force-dynamic";

type Params = Promise<{ orderNumber: string }>;
type Search = Promise<{ token?: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { orderNumber } = await params;
  return {
    title: `Agreement ${orderNumber}`,
    description: `Printable Smart Laybuy agreement for order ${orderNumber}.`,
  };
}

export default async function TokenOrderAgreementPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Search;
}) {
  const { orderNumber } = await params;
  const { token } = await searchParams;
  const access = await authorizeOrderAgreement({ orderNumber, token });
  if (!access.ok || !access.application) notFound();

  const pdfHref = token
    ? `/api/agreement/order/${encodeURIComponent(orderNumber)}/pdf?token=${encodeURIComponent(token)}`
    : `/api/agreement/order/${encodeURIComponent(orderNumber)}/pdf`;

  return (
    <OrderAgreementView
      orderNumber={access.application.contract.orderNumber}
      applicationNumber={access.application.applicationNumber}
      agreementHtml={access.application.agreementHtml}
      contentHash={access.application.contentHash}
      pdfHref={pdfHref}
    />
  );
}
