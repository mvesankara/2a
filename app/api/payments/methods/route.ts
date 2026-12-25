import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuthApi } from "@/lib/auth-middleware";
import { addPaymentMethodSchema } from "@/lib/payments";

export async function GET(request: NextRequest) {
  return requireAuthApi(request, async (_req, { userId }) => {
    const profile = await prisma.profile.findUnique({ where: { userId }, select: { id: true } });
    if (!profile) return NextResponse.json([]);

    const methods = await prisma.paymentMethod.findMany({
      where: { profileId: profile.id },
      orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
    });

    return NextResponse.json(methods);
  });
}

export async function POST(request: NextRequest) {
  return requireAuthApi(request, async (req, { userId }) => {
    const profile = await prisma.profile.findUnique({ where: { userId }, select: { id: true } });
    if (!profile) return NextResponse.json({ error: "Profil introuvable" }, { status: 404 });

    const body = await req.json().catch(() => null);
    const parsed = addPaymentMethodSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Données invalides", details: parsed.error.flatten() }, { status: 400 });
    }
    const { brand, last4, expMonth, expYear, makeDefault } = parsed.data;

    const existingCount = await prisma.paymentMethod.count({ where: { profileId: profile.id } });
    const shouldBeDefault = makeDefault || existingCount === 0;

    if (shouldBeDefault) {
      await prisma.paymentMethod.updateMany({ where: { profileId: profile.id }, data: { isDefault: false } });
    }

    const method = await prisma.paymentMethod.create({
      data: { profileId: profile.id, brand, last4, expMonth, expYear, isDefault: shouldBeDefault },
    });

    return NextResponse.json(method, { status: 201 });
  });
}
