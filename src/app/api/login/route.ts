import { compare } from "bcryptjs";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import {
  AUTH_EMAIL_LIMIT,
  AUTH_IP_LIMIT,
  AUTH_WINDOW_MS,
  clientIp,
  rateLimitResponse,
  takeRateLimit,
} from "@/lib/rate-limit";
import { applySessionCookie, linkUserContracts } from "@/lib/session";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const ipLimit = takeRateLimit(`login:ip:${clientIp(req)}`, AUTH_IP_LIMIT, AUTH_WINDOW_MS);
    if (!ipLimit.ok) return rateLimitResponse(ipLimit.retryAfterSec);

    const body = (await req.json()) as { email?: string; password?: string };
    const email = body.email?.trim().toLowerCase();
    const password = body.password || "";

    if (!email || !password) {
      return NextResponse.json({ error: "Enter your email and password." }, { status: 400 });
    }

    const emailLimit = takeRateLimit(`login:email:${email}`, AUTH_EMAIL_LIMIT, AUTH_WINDOW_MS);
    if (!emailLimit.ok) return rateLimitResponse(emailLimit.retryAfterSec);

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !(await compare(password, user.passwordHash))) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    const response = NextResponse.json({
      ok: true,
      user: { id: user.id, email: user.email, name: user.name },
    });
    applySessionCookie(response, user.id);

    try {
      await linkUserContracts(user.id, user.email);
    } catch (linkErr) {
      console.error("[login] linkUserContracts", linkErr);
    }

    return response;
  } catch (err) {
    console.error("[login]", err);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
