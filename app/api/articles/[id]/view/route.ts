import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { publishedArticlesWhere } from "@/lib/articles";
import { getArticleViewerFromCookies } from "@/lib/article-viewer";

export async function POST(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const viewer = await getArticleViewerFromCookies();
  const { count } = await prisma.article.updateMany({
    where: { id, ...publishedArticlesWhere(viewer) },
    data: { views: { increment: 1 } },
  });
  if (count === 0) return NextResponse.json({ error: "Article introuvable" }, { status: 404 });
  return NextResponse.json({ success: true });
}
