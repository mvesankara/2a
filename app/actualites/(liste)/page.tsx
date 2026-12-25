import type { Metadata } from "next";
import { Newspaper } from "lucide-react";
import PageHero from "@/components/layout/PageHero";
import FeaturedCarousel from "@/components/news/FeaturedCarousel";
import NewsletterCard from "@/components/news/NewsletterCard";
import { NewsCard, SideNewsCard } from "@/components/news/NewsCards";
import { NewsCategories, NewsPagination, NewsTabs } from "@/components/news/NewsNavigation";
import { getArticleViewerFromCookies } from "@/lib/article-viewer";
import {
  ARTICLES_PER_PAGE, SIDE_ARTICLES, featuredCount, parsePage, publishedArticlesWhere, sectionFromSlug,
} from "@/lib/articles";
import prisma from "@/lib/prisma";
import { publicImage } from "@/lib/public-image";

export const metadata: Metadata = {
  title: "Actualités – 2A Acteurs de l'Avenir",
  description: "Les nouveautés, les réalisations, les annonces et la vie de l'association 2A – Acteurs de l'Avenir.",
};

export default async function ActualitesPage({
  searchParams,
}: {
  searchParams: Promise<{ rubrique?: string | string[]; page?: string | string[] }>;
}) {
  const params = await searchParams;
  const first = (value?: string | string[]) => (Array.isArray(value) ? value[0] : value);
  const section = sectionFromSlug(first(params.rubrique));
  const activeSlug = section?.slug ?? null;

  const published = publishedArticlesWhere(await getArticleViewerFromCookies());
  const groups = await prisma.article.groupBy({ by: ["section"], where: published, _count: { _all: true } });
  const counts = Object.fromEntries(groups.map((g) => [g.section, g._count._all]));
  const total = section ? (counts[section.value] ?? 0) : groups.reduce((sum, g) => sum + g._count._all, 0);

  const featured = featuredCount(total);
  const leadCount = featured + SIDE_ARTICLES;
  const pageCount = Math.max(1, Math.ceil((total - leadCount) / ARTICLES_PER_PAGE));
  const page = parsePage(first(params.page), pageCount);
  const isFirstPage = page === 1;

  const rows = await prisma.article.findMany({
    where: { ...published, ...(section ? { section: section.value } : {}) },
    orderBy: [{ date: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }, { id: "asc" }],
    skip: isFirstPage ? 0 : leadCount + (page - 1) * ARTICLES_PER_PAGE,
    take: isFirstPage ? leadCount + ARTICLES_PER_PAGE : ARTICLES_PER_PAGE,
    select: {
      id: true, title: true, summary: true, section: true, imageUrl: true, views: true, date: true, createdAt: true,
    },
  });
  const articles = rows.map(({ createdAt, ...article }) => ({ ...article, date: article.date ?? createdAt }));
  const side = isFirstPage ? articles.slice(featured, leadCount) : [];
  const latest = isFirstPage ? articles.slice(leadCount) : articles;

  return (
    <>
      <PageHero
        title="Actualités"
        breadcrumb="Actualités"
        description="Découvrez les nouveautés, les réalisations, les annonces et la vie de notre association."
        imageSrc={publicImage("/images/about-hero.jpg")}
      />

      <div className="container mx-auto grid grid-cols-1 gap-6 px-4 py-6 xl:grid-cols-[minmax(0,1fr)_340px] xl:px-6">
        <div className="min-w-0">
          <NewsTabs activeSlug={activeSlug} />

          {articles.length === 0 && (
            <div className="py-20 text-center text-gray-600">
              <Newspaper size={44} strokeWidth={1.25} className="mx-auto mb-3 text-gray-300" aria-hidden="true" />
              <p>Aucune actualité {section ? `dans la rubrique « ${section.label} »` : "publiée"} pour le moment.</p>
            </div>
          )}

          {isFirstPage && articles.length > 0 && (
            <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-[1.35fr_1fr]">
              <FeaturedCarousel key={activeSlug ?? "toutes"} articles={articles.slice(0, featured)} />
              {side.length > 0 && (
                <div className="flex flex-col gap-4 lg:min-h-80 lg:self-start">
                  {side.map((article) => <SideNewsCard key={article.id} article={article} />)}
                </div>
              )}
            </div>
          )}

          {latest.length > 0 && (
            <section aria-labelledby="latest-news" className={isFirstPage ? "mt-4 border-t border-gray-200 pt-4" : "mt-6"}>
              <h2 id="latest-news" className="mb-4 flex items-center gap-3 text-2xl font-bold text-gray-900">
                <span className="h-7 w-1.5 rounded-full bg-accent" aria-hidden="true" /> Dernières actualités
              </h2>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {latest.map((article) => <NewsCard key={article.id} article={article} />)}
              </div>
            </section>
          )}

          <NewsPagination activeSlug={activeSlug} page={page} pageCount={pageCount} />
        </div>

        <aside className="grid content-start gap-5 md:grid-cols-2 xl:grid-cols-1">
          <NewsCategories activeSlug={activeSlug} counts={counts} />
          <NewsletterCard />
        </aside>
      </div>
    </>
  );
}
