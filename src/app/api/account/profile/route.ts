import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { normalizeDob } from "@/lib/dob";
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
    const existing = await prisma.user.findUnique({
      where: { id: userId },
      select: { dateOfBirth: true, idType: true, idNumber: true },
    });
    if (!existing) {
      return NextResponse.json({ error: "Not signed in." }, { status: 401 });
    }

    const fillMissing: { dateOfBirth?: string; idType?: string; idNumber?: string } = {};
    if (!existing.dateOfBirth && data.dateOfBirth) {
      const dob = normalizeDob(data.dateOfBirth);
      if (!dob) {
        return NextResponse.json({ error: "Enter a valid date of birth (dd/mm/yyyy)" }, { status: 400 });
      }
      fillMissing.dateOfBirth = dob;
    }
    if (!existing.idType && data.idType?.trim()) fillMissing.idType = data.idType.trim();
    if (!existing.idNumber && data.idNumber?.trim()) fillMissing.idNumber = data.idNumber.trim();

    const user = await prisma.user.update({
      where: { id: userId },
      data: {
        name: data.name.trim(),
        address: data.address.trim(),
        deliveryAddress: deliveryAddress.trim(),
        homePhone: data.homePhone?.trim() || "",
        mobilePhone: data.mobilePhone.trim(),
        ...fillMissing,
      },
      select: {
        name: true,
        address: true,
        deliveryAddress: true,
        homePhone: true,
        mobilePhone: true,
        dateOfBirth: true,
        idType: true,
        idNumber: true,
      },
    });

    return NextResponse.json({ ok: true, user });
  } catch (err) {
    console.error("[account/profile]", err);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
