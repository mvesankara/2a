import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuthApi } from "@/lib/auth-middleware";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return requireAuthApi(request, async (req, { userId }) => {
    const profile = await prisma.profile.findUnique({ where: { userId }, select: { id: true } });
    if (!profile) return NextResponse.json({ error: "Profil introuvable" }, { status: 404 });

    const method = await prisma.paymentMethod.findFirst({ where: { id, profileId: profile.id } });
    if (!method) return NextResponse.json({ error: "Moyen de paiement introuvable" }, { status: 404 });

    const body = await req.json().catch(() => ({}));
    if (body?.action !== "make_default") {
      return NextResponse.json({ error: "Action inconnue" }, { status: 400 });
    }

    await prisma.$transaction([
      prisma.paymentMethod.updateMany({ where: { profileId: profile.id }, data: { isDefault: false } }),
      prisma.paymentMethod.update({ where: { id }, data: { isDefault: true } }),
    ]);

    return NextResponse.json({ ok: true });
  });
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return requireAuthApi(request, async (_req, { userId }) => {
    const profile = await prisma.profile.findUnique({ where: { userId }, select: { id: true } });
    if (!profile) return NextResponse.json({ error: "Profil introuvable" }, { status: 404 });

    const method = await prisma.paymentMethod.findFirst({ where: { id, profileId: profile.id } });
    if (!method) return NextResponse.json({ error: "Moyen de paiement introuvable" }, { status: 404 });

    await prisma.paymentMethod.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  });
}
