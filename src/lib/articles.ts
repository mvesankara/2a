import { z } from "zod";
import type { Prisma } from "@prisma/client";

export const ARTICLE_SECTIONS = [
  { value: "projets", slug: "projets", label: "Projets", singular: "Projet" },
  { value: "evenements", slug: "evenements", label: "Événements", singular: "Événement" },
  { value: "vie_associative", slug: "vie-associative", label: "Vie associative", singular: "Vie associative" },
  { value: "formations", slug: "formations", label: "Formations", singular: "Formation" },
] as const;

export type ArticleSection = (typeof ARTICLE_SECTIONS)[number]["value"];

export const DEFAULT_ARTICLE_SECTION: ArticleSection = "vie_associative";

export const articleSectionSchema = z.enum(
  ARTICLE_SECTIONS.map((s) => s.value) as [ArticleSection, ...ArticleSection[]]
);

export function sectionFromSlug(slug: string | undefined) {
  return ARTICLE_SECTIONS.find((s) => s.slug === slug) ?? null;
}

export function sectionSingular(value: string): string {
  return ARTICLE_SECTIONS.find((s) => s.value === value)?.singular ?? "Actualité";
}

export interface ArticleViewer {
  profileId: string;
  isAdmin: boolean;
}

export function publishedArticlesWhere(viewer: ArticleViewer | null): Prisma.ArticleWhereInput {
  return { published: true, visibility: { in: viewer ? ["public", "membres"] : ["public"] } };
}

/** Un article « prive » n'est lisible que par son auteur, y compris face à un administrateur. */
export function readableArticlesWhere(viewer: ArticleViewer | null): Prisma.ArticleWhereInput {
  if (!viewer) return publishedArticlesWhere(null);
  return {
    OR: [
      { authorProfileId: viewer.profileId },
      viewer.isAdmin ? { visibility: { not: "prive" } } : publishedArticlesWhere(viewer),
    ],
  };
}

export const SIDE_ARTICLES = 2;
export const ARTICLES_PER_PAGE = 6;

/** Garde des articles pour la liste avant d'allonger le carrousel « À la une » (1 à 4). */
export function featuredCount(total: number): number {
  return Math.min(4, Math.max(1, total - SIDE_ARTICLES - 3));
}

export function parsePage(value: string | undefined, pageCount: number): number {
  const page = Number(value);
  if (!Number.isInteger(page) || page < 1) return 1;
  return Math.min(page, Math.max(1, pageCount));
}

export function newsHref(sectionSlug: string | null, page = 1): string {
  const params = new URLSearchParams();
  if (sectionSlug) params.set("rubrique", sectionSlug);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/actualites?${query}` : "/actualites";
}

export function formatArticleDate(date: Date | null): string {
  return date
    ? date.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" })
    : "";
}
