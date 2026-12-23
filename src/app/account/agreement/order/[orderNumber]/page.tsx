import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { OrderAgreementView } from "@/components/OrderAgreementView";
import { authorizeOrderAgreement } from "@/lib/agreement-access";

export const dynamic = "force-dynamic";

type Params = Promise<{ orderNumber: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { orderNumber } = await params;
  return {
    title: `Agreement ${orderNumber}`,
    description: `Your Smart Laybuy order agreement ${orderNumber}.`,
  };
}

export default async function AccountOrderAgreementPage({ params }: { params: Params }) {
  const { orderNumber } = await params;
  const access = await authorizeOrderAgreement({ orderNumber });
  if (!access.ok && access.status === 401) {
    redirect(`/login?next=${encodeURIComponent(`/account/agreement/order/${orderNumber}`)}`);
  }
  if (!access.ok || !access.application) notFound();

  return (
    <OrderAgreementView
      orderNumber={access.application.contract.orderNumber}
      applicationNumber={access.application.applicationNumber}
      agreementHtml={access.application.agreementHtml}
      contentHash={access.application.contentHash}
      pdfHref={`/api/agreement/order/${encodeURIComponent(orderNumber)}/pdf`}
    />
  );
}
