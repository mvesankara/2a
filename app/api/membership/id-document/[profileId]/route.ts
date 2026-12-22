import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getUserFromRequestOrCookie } from "@/lib/auth-middleware";
import { canReviewMemberships } from "@/lib/membership-review";
import { readIdDocument } from "@/lib/private-storage";

// GET /api/membership/id-document/:profileId — pièce d'identité, visible par son titulaire et par le bureau.
export async function GET(request: NextRequest, { params }: { params: Promise<{ profileId: string }> }) {
  const auth = getUserFromRequestOrCookie(request);
  if (!auth) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const { profileId } = await params;
  const [viewer, owner] = await Promise.all([
    prisma.profile.findUnique({ where: { userId: auth.userId }, select: { id: true, role: true, status: true } }),
    prisma.profile.findUnique({ where: { id: profileId }, select: { id: true, idDocumentUrl: true } }),
  ]);
  const isOwner = !!viewer && viewer.id === owner?.id;
  const isReviewer = viewer?.status === "approved" && canReviewMemberships(viewer.role);
  // Même réponse pour « introuvable » et « interdit » : on ne révèle pas l'existence du document.
  if (!owner || (!isOwner && !isReviewer)) {
    return NextResponse.json({ error: "Document introuvable" }, { status: 404 });
  }

  const file = await readIdDocument(owner.idDocumentUrl);
  if (!file) return NextResponse.json({ error: "Document introuvable" }, { status: 404 });

  const inline = file.contentType !== "application/octet-stream";
  return new NextResponse(new Uint8Array(file.data), {
    headers: {
      "Content-Type": file.contentType,
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="piece-identite"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      // Le bac à sable CSP empêche Chrome d'afficher les PDF : on ne l'applique qu'aux images.
      ...(file.contentType.startsWith("image/") ? { "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox" } : {}),
      "Referrer-Policy": "no-referrer",
    },
  });
}
