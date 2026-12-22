import { cookies } from "next/headers";
import prisma from "@/lib/prisma";
import { verifyToken } from "@/lib/jwt";
import type { ArticleViewer } from "@/lib/articles";

export async function getArticleViewer(userId: string | undefined): Promise<ArticleViewer | null> {
  if (!userId) return null;
  const profile = await prisma.profile.findUnique({ where: { userId }, select: { id: true, role: true } });
  return profile ? { profileId: profile.id, isAdmin: profile.role === "administrateur" } : null;
}

export async function getArticleViewerFromCookies(): Promise<ArticleViewer | null> {
  const token = (await cookies()).get("token")?.value;
  if (!token) return null;
  try {
    return await getArticleViewer(verifyToken(token).userId);
  } catch {
    return null;
  }
}
