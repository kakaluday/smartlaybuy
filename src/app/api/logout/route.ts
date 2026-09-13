import { NextResponse } from "next/server";
import { clearSessionOnResponse } from "@/lib/session";

export const runtime = "nodejs";

export async function POST() {
  const response = NextResponse.json({ ok: true });
  clearSessionOnResponse(response);
  return response;
}
