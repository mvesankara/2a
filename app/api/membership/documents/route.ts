import { NextRequest, NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import prisma from "@/lib/prisma";
import { requireAuthApi } from "@/lib/auth-middleware";
import { deleteIdDocument, saveIdDocument, validateIdDocument } from "@/lib/private-storage";

const AVATAR_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const AVATAR_MAX_BYTES = 5 * 1024 * 1024;

export async function POST(request: NextRequest) {
  return requireAuthApi(request, async (req, { userId }) => {
    const formData = await req.formData().catch(() => null);
    if (!formData) return NextResponse.json({ error: "Formulaire invalide" }, { status: 400 });
    const profilePhoto = formData.get("profilePhoto");
    const idDocument = formData.get("idDocument");

    const profile = await prisma.profile.findUnique({ where: { userId }, select: { id: true, idDocumentUrl: true } });
    if (!profile) return NextResponse.json({ error: "Profil introuvable" }, { status: 404 });

    const updates: { avatarUrl?: string; idDocumentUrl?: string } = {};

    if (profilePhoto instanceof File && profilePhoto.size > 0) {
      const ext = AVATAR_TYPES[profilePhoto.type];
      if (!ext || profilePhoto.size > AVATAR_MAX_BYTES) {
        return NextResponse.json({ error: "Photo : JPG, PNG ou WebP de 5 Mo maximum." }, { status: 400 });
      }
      const dir = path.join(process.cwd(), "public", "uploads", "avatars");
      const filename = `${userId}-avatar.${ext}`;
      await mkdir(dir, { recursive: true });
      await writeFile(path.join(dir, filename), Buffer.from(await profilePhoto.arrayBuffer()));
      updates.avatarUrl = `/uploads/avatars/${filename}`;
    }

    if (idDocument instanceof File && idDocument.size > 0) {
      const error = validateIdDocument(idDocument);
      if (error) return NextResponse.json({ error: `Pièce d'identité : ${error}` }, { status: 400 });
      // Stockée hors de public/ : lisible uniquement via /api/membership/id-document/:profileId.
      updates.idDocumentUrl = await saveIdDocument(idDocument);
    }

    if (Object.keys(updates).length > 0) {
      await prisma.profile.update({ where: { id: profile.id }, data: updates });
      if (updates.idDocumentUrl) await deleteIdDocument(profile.idDocumentUrl);
    }

    return NextResponse.json({ message: "Documents enregistrés." });
  });
}
