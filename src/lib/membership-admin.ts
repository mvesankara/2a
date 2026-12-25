import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth-middleware";
import { canReviewMemberships } from "@/lib/membership-review";

export interface Reviewer {
  profileId: string;
  role: string;
  name: string;
}

/**
 * Garde des routes du back-office : utilisateur connecté, profil validé et rôle bureau/administrateur.
 * Le rôle est relu en base à chaque requête : un retrait de droits prend effet immédiatement.
 */
export async function requireReviewerApi(
  request: NextRequest,
  handler: (reviewer: Reviewer) => Promise<NextResponse>,
): Promise<NextResponse> {
  const auth = getUserFromRequest(request);
  if (!auth) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const profile = await prisma.profile.findUnique({
    where: { userId: auth.userId },
    select: { id: true, role: true, status: true, firstName: true, lastName: true, fullName: true },
  });
  if (!profile || profile.status !== "approved" || !canReviewMemberships(profile.role)) {
    return NextResponse.json({ error: "Accès réservé au bureau et aux administrateurs." }, { status: 403 });
  }
  const name = profile.fullName || [profile.firstName, profile.lastName].filter(Boolean).join(" ") || "Le bureau";
  return handler({ profileId: profile.id, role: profile.role!, name });
}
