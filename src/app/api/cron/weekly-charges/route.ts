import { NextResponse } from "next/server";
import { chargeDueContracts } from "@/lib/billing";

export const runtime = "nodejs";
export const maxDuration = 60;

function authorized(req: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return false;
  const header = req.headers.get("authorization") || "";
  const bearer = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  const query = new URL(req.url).searchParams.get("secret") || "";
  return bearer === secret || query === secret;
}

export async function POST(req: Request) {
  if (!authorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await chargeDueContracts(25);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error("[cron weekly-charges]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Cron failed" },
      { status: 500 },
    );
  }
}

/** Allow GET for simple uptime/cron pingers that only support GET. */
export async function GET(req: Request) {
  return POST(req);
}
