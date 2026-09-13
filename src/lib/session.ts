import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

const COOKIE_NAME = "slb_session";
const MAX_AGE_SEC = 60 * 60 * 24 * 30;

function shouldUseSecureCookies() {
  return (
    process.env.NODE_ENV === "production" ||
    (process.env.NEXT_PUBLIC_APP_URL ?? "").startsWith("https://")
  );
}

function sessionCookieOptions(maxAge = MAX_AGE_SEC) {
  return {
    httpOnly: true,
    secure: shouldUseSecureCookies(),
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}

function sessionSecret() {
  const secret = process.env.NEXTAUTH_SECRET?.trim();
  if (!secret) throw new Error("NEXTAUTH_SECRET is not set");
  return secret;
}

function sign(payload: string) {
  return createHmac("sha256", sessionSecret()).update(payload).digest("base64url");
}

function encodeSession(userId: string) {
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE_SEC;
  const payload = Buffer.from(JSON.stringify({ userId, exp }), "utf8").toString("base64url");
  return `${payload}.${sign(payload)}`;
}

function decodeSession(token: string): { userId: string; exp: number } | null {
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;

  const expected = sign(payload);
  try {
    const a = Buffer.from(sig, "utf8");
    const b = Buffer.from(expected, "utf8");
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  } catch {
    return null;
  }

  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      userId?: string;
      exp?: number;
    };
    if (!data.userId || !data.exp || data.exp < Math.floor(Date.now() / 1000)) return null;
    return { userId: data.userId, exp: data.exp };
  } catch {
    return null;
  }
}

/** Prefer this in Route Handlers — Set-Cookie on the response is reliable on Hostinger. */
export function applySessionCookie(response: NextResponse, userId: string) {
  response.cookies.set(COOKIE_NAME, encodeSession(userId), sessionCookieOptions());
}

export function clearSessionOnResponse(response: NextResponse) {
  response.cookies.set(COOKIE_NAME, "", sessionCookieOptions(0));
}

export async function setSessionCookie(userId: string) {
  const store = await cookies();
  store.set(COOKIE_NAME, encodeSession(userId), sessionCookieOptions());
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

export async function getSessionUserId() {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return decodeSession(token)?.userId ?? null;
}

/** Attach guest checkout orders to the logged-in account when emails match. */
export async function linkUserContracts(userId: string, email: string) {
  const normalized = email.toLowerCase();
  await prisma.laybuyContract.updateMany({
    where: {
      userId: null,
      OR: [{ customerEmail: normalized }, { customerEmail: email }],
    },
    data: { userId },
  });

  await prisma.payment.updateMany({
    where: {
      userId: null,
      contract: { userId },
    },
    data: { userId },
  });
}

export async function getCurrentUser() {
  const userId = await getSessionUserId();
  if (!userId) return null;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      name: true,
      dateOfBirth: true,
      address: true,
      deliveryAddress: true,
      homePhone: true,
      mobilePhone: true,
      idType: true,
      idNumber: true,
      agreements: {
        orderBy: { createdAt: "desc" },
        select: { agreementNumber: true, createdAt: true, emailStatus: true },
      },
      payments: {
        where: { status: "succeeded" },
        select: { id: true, amountCents: true },
      },
    },
  });

  if (!user) return null;

  await linkUserContracts(user.id, user.email);

  const contracts = await prisma.laybuyContract.findMany({
    where: {
      OR: [{ userId: user.id }, { customerEmail: user.email }, { customerEmail: user.email.toLowerCase() }],
    },
    orderBy: { createdAt: "desc" },
    select: {
      orderNumber: true,
      status: true,
      productName: true,
      totalCents: true,
      paidCents: true,
      weeklyCents: true,
      nextChargeAt: true,
      createdAt: true,
      payments: {
        where: { status: "succeeded" },
        select: { id: true, amountCents: true, createdAt: true },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  return { ...user, contracts };
}
