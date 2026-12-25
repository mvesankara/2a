import { NextRequest, NextResponse } from "next/server";
import { unlink } from "fs/promises";
import path from "path";
import prisma from "@/lib/prisma";
import { requireAuthApi } from "@/lib/auth-middleware";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return requireAuthApi(request, async (req, { userId }) => {
    const profile = await prisma.profile.findUnique({ where: { userId }, select: { id: true } });
    if (!profile) return NextResponse.json({ error: "Profil introuvable" }, { status: 404 });

    const document = await prisma.document.findUnique({ where: { id } });
    if (!document) return NextResponse.json({ error: "Document introuvable" }, { status: 404 });

    const body = await req.json().catch(() => ({}));

    if (body?.action === "toggle_favorite") {
      if (document.ownerId !== profile.id) {
        return NextResponse.json({ error: "Accès non autorisé" }, { status: 403 });
      }
      const updated = await prisma.document.update({ where: { id }, data: { isFavorite: !document.isFavorite } });
      return NextResponse.json(updated);
    }

    if (body?.action === "move_folder") {
      if (document.ownerId !== profile.id) {
        return NextResponse.json({ error: "Accès non autorisé" }, { status: 403 });
      }
      const folderId = typeof body.folderId === "string" ? body.folderId : null;
      if (folderId) {
        const folder = await prisma.documentFolder.findFirst({ where: { id: folderId, ownerId: profile.id } });
        if (!folder) return NextResponse.json({ error: "Dossier introuvable" }, { status: 404 });
      }
      const updated = await prisma.document.update({ where: { id }, data: { folderId } });
      return NextResponse.json(updated);
    }

    return NextResponse.json({ error: "Action inconnue" }, { status: 400 });
  });
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return requireAuthApi(request, async (_req, { userId }) => {
    const profile = await prisma.profile.findUnique({ where: { userId }, select: { id: true } });
    if (!profile) return NextResponse.json({ error: "Profil introuvable" }, { status: 404 });

    const document = await prisma.document.findUnique({ where: { id } });
    if (!document) return NextResponse.json({ error: "Document introuvable" }, { status: 404 });
    if (document.ownerId !== profile.id) {
      return NextResponse.json({ error: "Accès non autorisé" }, { status: 403 });
    }

    await prisma.document.delete({ where: { id } });

    if (document.url?.startsWith("/uploads/documents/")) {
      const filePath = path.join(process.cwd(), "public", document.url);
      await unlink(filePath).catch(() => {});
    }

    return NextResponse.json({ ok: true });
  });
}
