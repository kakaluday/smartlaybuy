import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { profileUpdateSchema } from "@/lib/profile-schema";
import { getSessionUserId } from "@/lib/session";

export async function PATCH(req: Request) {
  try {
    const userId = await getSessionUserId();
    if (!userId) {
      return NextResponse.json({ error: "Not signed in." }, { status: 401 });
    }

    const body = await req.json();
    const parsed = profileUpdateSchema.safeParse({
      ...body,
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
    const deliveryAddress = data.sameAsDelivery ? data.address : data.deliveryAddress;

    const user = await prisma.user.update({
      where: { id: userId },
      data: {
        name: data.name.trim(),
        address: data.address.trim(),
        deliveryAddress: deliveryAddress.trim(),
        homePhone: data.homePhone?.trim() || "",
        mobilePhone: data.mobilePhone.trim(),
      },
      select: {
        name: true,
        address: true,
        deliveryAddress: true,
        homePhone: true,
        mobilePhone: true,
      },
    });

    return NextResponse.json({ ok: true, user });
  } catch (err) {
    console.error("[account/profile]", err);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
