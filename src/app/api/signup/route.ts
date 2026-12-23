import { hash } from "bcryptjs";
import { NextResponse } from "next/server";
import { generateSignupAgreementPdf } from "@/lib/agreement-pdf";
import { buildContractHtml } from "@/lib/contract-template";
import { prisma } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { buildSignupWelcomeEmail } from "@/lib/signup-agreement";
import { normalizeDob } from "@/lib/dob";
import {
  AUTH_EMAIL_LIMIT,
  AUTH_IP_LIMIT,
  AUTH_WINDOW_MS,
  clientIp,
  rateLimitResponse,
  takeRateLimit,
} from "@/lib/rate-limit";
import { applySessionCookie } from "@/lib/session";
import { resolvedSignupDeliveryAddress, signupSchema } from "@/lib/signup-schema";
import { TERMS_VERSION } from "@/lib/terms";

function agreementNumber() {
  const n = Date.now().toString().slice(-8);
  return `SLB-${n}`;
}

export async function POST(req: Request) {
  try {
    const ipLimit = takeRateLimit(`signup:ip:${clientIp(req)}`, AUTH_IP_LIMIT, AUTH_WINDOW_MS);
    if (!ipLimit.ok) return rateLimitResponse(ipLimit.retryAfterSec);

    const body = await req.json();
    const parsed = signupSchema.safeParse({
      ...body,
      acceptTerms: body.acceptTerms === true || body.acceptTerms === "true" || body.acceptTerms === "on",
      acceptAge: body.acceptAge === true || body.acceptAge === "true" || body.acceptAge === "on",
      sameAsDelivery:
        body.sameAsDelivery === true || body.sameAsDelivery === "true" || body.sameAsDelivery === "on",
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid form" },
        { status: 400 },
      );
    }

    const data = parsed.data;
    const emailLimit = takeRateLimit(`signup:email:${data.email.toLowerCase()}`, AUTH_EMAIL_LIMIT, AUTH_WINDOW_MS);
    if (!emailLimit.ok) return rateLimitResponse(emailLimit.retryAfterSec);

    const dateOfBirth = normalizeDob(data.dateOfBirth);
    if (!dateOfBirth) {
      return NextResponse.json({ error: "Enter a valid date of birth (dd/mm/yyyy)" }, { status: 400 });
    }
    const deliveryAddress = resolvedSignupDeliveryAddress(data);

    const existing = await prisma.user.findUnique({ where: { email: data.email.toLowerCase() } });
    if (existing) {
      return NextResponse.json({ error: "An account with this email already exists. Please sign in." }, { status: 409 });
    }

    const passwordHash = await hash(data.password, 10);
    const now = new Date();
    const number = agreementNumber();

    const user = await prisma.user.create({
      data: {
        email: data.email.toLowerCase(),
        name: data.name.trim(),
        passwordHash,
        dateOfBirth,
        address: data.address.trim(),
        deliveryAddress: deliveryAddress.trim(),
        homePhone: data.homePhone?.trim() || "",
        mobilePhone: data.mobilePhone.trim(),
        idType: data.idType,
        idNumber: data.idNumber.trim(),
        acceptedTermsAt: now,
        acceptedAgeAt: now,
      },
    });

    const party = {
      agreementNumber: number,
      signedAt: now,
      customerName: user.name,
      customerEmail: user.email,
      dateOfBirth,
      address: data.address.trim(),
      deliveryAddress: deliveryAddress.trim(),
      homePhone: data.homePhone?.trim() || "",
      mobilePhone: data.mobilePhone.trim(),
      idType: data.idType,
      idNumber: data.idNumber.trim(),
    };
    const contractHtml = buildContractHtml(party);
    const welcome = buildSignupWelcomeEmail({
      customerName: user.name,
      agreementNumber: number,
    });

    let pdf: Buffer | null = null;
    try {
      pdf = await generateSignupAgreementPdf(party);
    } catch (err) {
      console.error("[signup] agreement PDF generation failed", err);
    }

    const emailResult = await sendEmail({
      to: user.email,
      subject: welcome.subject,
      html: welcome.html,
      attachments: pdf ? [{ filename: welcome.filename, content: pdf }] : undefined,
    });

    const agreement = await prisma.customerAgreement.create({
      data: {
        userId: user.id,
        agreementNumber: number,
        customerName: user.name,
        customerEmail: user.email,
        dateOfBirth,
        address: data.address.trim(),
        deliveryAddress: deliveryAddress.trim(),
        homePhone: data.homePhone?.trim() || "",
        mobilePhone: data.mobilePhone.trim(),
        idType: data.idType,
        idNumber: data.idNumber.trim(),
        contractHtml,
        emailedAt: emailResult.ok && !emailResult.skipped ? now : null,
        emailStatus: !emailResult.ok ? "failed" : emailResult.skipped ? "skipped" : "sent",
        emailError: emailResult.ok ? null : emailResult.error,
        termsVersion: TERMS_VERSION,
        ipAddress: clientIp(req),
        userAgent: req.headers.get("user-agent")?.slice(0, 1000) || null,
      },
    });

    const response = NextResponse.json({
      ok: true,
      agreementNumber: agreement.agreementNumber,
      agreementId: agreement.id,
      emailStatus: agreement.emailStatus,
      message:
        agreement.emailStatus === "sent"
          ? "Account created. Your Smartlaybuy agreement has been emailed to you."
          : agreement.emailStatus === "skipped"
            ? "Account created. Agreement saved — email is not configured yet (add RESEND_API_KEY). You can view/download it now."
            : "Account created, but the agreement email failed to send. You can still view it online.",
    });
    applySessionCookie(response, user.id);
    return response;
  } catch (err) {
    console.error("[signup]", err);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
