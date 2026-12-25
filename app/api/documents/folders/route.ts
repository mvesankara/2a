import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuthApi } from "@/lib/auth-middleware";
import { createFolderSchema } from "@/lib/documents";

export async function GET(request: NextRequest) {
  return requireAuthApi(request, async (_req, { userId }) => {
    const profile = await prisma.profile.findUnique({ where: { userId }, select: { id: true } });
    if (!profile) return NextResponse.json([]);

    const folders = await prisma.documentFolder.findMany({
      where: { ownerId: profile.id },
      include: { _count: { select: { documents: true } } },
      orderBy: { name: "asc" },
    });

    return NextResponse.json(folders);
  });
}

export async function POST(request: NextRequest) {
  return requireAuthApi(request, async (req, { userId }) => {
    const profile = await prisma.profile.findUnique({ where: { userId }, select: { id: true } });
    if (!profile) return NextResponse.json({ error: "Profil introuvable" }, { status: 404 });

    const body = await req.json().catch(() => null);
    const parsed = createFolderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Nom de dossier invalide", details: parsed.error.flatten() }, { status: 400 });
    }

    const folder = await prisma.documentFolder.create({
      data: { name: parsed.data.name, ownerId: profile.id },
    });

    return NextResponse.json(folder, { status: 201 });
  });
}
