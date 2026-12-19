import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuthApi } from "@/lib/auth-middleware";

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string; profileId: string }> }) {
  const { id, profileId } = await params;
  return requireAuthApi(request, async (_req, { userId }) => {
    const profile = await prisma.profile.findUnique({ where: { userId }, select: { id: true } });
    if (!profile) return NextResponse.json({ error: "Profil introuvable" }, { status: 404 });

    const document = await prisma.document.findUnique({ where: { id } });
    if (!document || document.ownerId !== profile.id) {
      return NextResponse.json({ error: "Accès non autorisé" }, { status: 403 });
    }

    await prisma.documentShare.deleteMany({ where: { documentId: id, profileId } });
    return NextResponse.json({ ok: true });
  });
}
