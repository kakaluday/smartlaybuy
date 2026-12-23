import { NextResponse } from "next/server";
import { chargeDueContracts } from "@/lib/billing";
import { authorizeCronRequest } from "@/lib/cron-auth";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: Request) {
  if (!process.env.CRON_SECRET?.trim()) {
    console.error("[cron weekly-charges] CRON_SECRET is not set");
    return NextResponse.json({ error: "Cron is not configured" }, { status: 500 });
  }

  if (!authorizeCronRequest(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await chargeDueContracts(25);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error("[cron weekly-charges]", err);
    return NextResponse.json({ error: "Cron failed" }, { status: 500 });
  }
}

/** Allow GET for simple uptime/cron pingers that only support GET. Header auth only. */
export async function GET(req: Request) {
  return POST(req);
}
