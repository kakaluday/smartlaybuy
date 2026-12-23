import { isAdminEmail } from "@/lib/admin-auth";
import { verifyAgreementToken } from "@/lib/agreement-token";
import { prisma } from "@/lib/db";
import { getCurrentUser, getSessionUserId } from "@/lib/session";

export async function authorizeSignupAgreement(agreementNumber: string) {
  const userId = await getSessionUserId();
  if (!userId) return { ok: false as const, status: 401 as const, agreement: null };

  const user = await getCurrentUser();
  if (!user) return { ok: false as const, status: 401 as const, agreement: null };

  const agreement = await prisma.customerAgreement.findUnique({
    where: { agreementNumber },
  });
  if (!agreement) return { ok: false as const, status: 404 as const, agreement: null };

  if (agreement.userId === user.id || isAdminEmail(user.email)) {
    return { ok: true as const, agreement, via: agreement.userId === user.id ? ("owner" as const) : ("admin" as const) };
  }

  return { ok: false as const, status: 403 as const, agreement };
}

export async function loadOrderApplication(orderNumber: string) {
  return prisma.laybuyApplication.findFirst({
    where: { contract: { orderNumber } },
    include: {
      contract: {
        select: {
          id: true,
          orderNumber: true,
          userId: true,
          customerEmail: true,
          customerName: true,
          productName: true,
          totalCents: true,
          paidCents: true,
          weeklyCents: true,
          status: true,
          nextChargeAt: true,
        },
      },
    },
  });
}

export async function authorizeOrderAgreement(opts: {
  orderNumber: string;
  token?: string | null;
}) {
  const application = await loadOrderApplication(opts.orderNumber);
  if (!application) return { ok: false as const, status: 404 as const, application: null };

  if (opts.token && verifyAgreementToken(opts.token, opts.orderNumber)) {
    return { ok: true as const, application, via: "token" as const };
  }

  const userId = await getSessionUserId();
  if (!userId) return { ok: false as const, status: 401 as const, application };

  const user = await getCurrentUser();
  if (!user) return { ok: false as const, status: 401 as const, application };

  if (isAdminEmail(user.email)) {
    return { ok: true as const, application, via: "admin" as const };
  }

  const owns =
    application.contract.userId === user.id ||
    application.email.toLowerCase() === user.email.toLowerCase() ||
    (application.contract.customerEmail || "").toLowerCase() === user.email.toLowerCase();

  if (!owns) return { ok: false as const, status: 404 as const, application };
  return { ok: true as const, application, via: "owner" as const };
}

export async function requireAdminUser() {
  const user = await getCurrentUser();
  if (!user) return { ok: false as const, reason: "unauthenticated" as const, user: null };
  if (!isAdminEmail(user.email)) return { ok: false as const, reason: "forbidden" as const, user };
  return { ok: true as const, user };
}
