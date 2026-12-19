import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuthApi } from "@/lib/auth-middleware";
import { shareDocumentSchema } from "@/lib/documents";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return requireAuthApi(request, async (_req, { userId }) => {
    const profile = await prisma.profile.findUnique({ where: { userId }, select: { id: true } });
    if (!profile) return NextResponse.json([]);

    const document = await prisma.document.findUnique({ where: { id } });
    if (!document || document.ownerId !== profile.id) {
      return NextResponse.json({ error: "Accès non autorisé" }, { status: 403 });
    }

    const shares = await prisma.documentShare.findMany({
      where: { documentId: id },
      include: { profile: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } } },
    });

    return NextResponse.json(shares);
  });
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return requireAuthApi(request, async (req, { userId }) => {
    const profile = await prisma.profile.findUnique({ where: { userId }, select: { id: true } });
    if (!profile) return NextResponse.json({ error: "Profil introuvable" }, { status: 404 });

    const document = await prisma.document.findUnique({ where: { id } });
    if (!document || document.ownerId !== profile.id) {
      return NextResponse.json({ error: "Accès non autorisé" }, { status: 403 });
    }

    const body = await req.json().catch(() => null);
    const parsed = shareDocumentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Données invalides", details: parsed.error.flatten() }, { status: 400 });
    }

    await prisma.documentShare.createMany({
      data: parsed.data.profileIds.map((profileId) => ({ documentId: id, profileId })),
      skipDuplicates: true,
    });

    const shares = await prisma.documentShare.findMany({
      where: { documentId: id },
      include: { profile: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } } },
    });

    return NextResponse.json(shares, { status: 201 });
  });
}
