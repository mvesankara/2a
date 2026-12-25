import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Lock } from "lucide-react";
import ArticleCover from "@/components/news/ArticleCover";
import { ArticleMeta, SectionBadge } from "@/components/news/ArticleMeta";
import ViewTracker from "@/components/news/ViewTracker";
import { renderArticleHtml } from "@/lib/article-html";
import { getArticleViewerFromCookies } from "@/lib/article-viewer";
import { readableArticlesWhere } from "@/lib/articles";
import prisma from "@/lib/prisma";

type Props = { params: Promise<{ id: string }> };

const loadArticle = cache(async (id: string) => {
  const viewer = await getArticleViewerFromCookies();
  const article = await prisma.article.findFirst({
    where: { id, AND: [readableArticlesWhere(viewer)] },
    include: { authorProfile: { select: { firstName: true, lastName: true } } },
  });
  if (article) return { article, membersOnly: false };

  const membersOnly =
    !viewer && (await prisma.article.count({ where: { id, published: true, visibility: "membres" } })) > 0;
  return { article: null, membersOnly };
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { article, membersOnly } = await loadArticle((await params).id);
  if (membersOnly) return { title: "Article réservé aux membres – 2A", robots: { index: false } };
  if (!article) return { title: "Article introuvable – 2A" };
  return { title: `${article.title} – 2A Acteurs de l'Avenir`, description: article.summary };
}

export default async function ArticlePage({ params }: Props) {
  const { id } = await params;
  const { article, membersOnly } = await loadArticle(id);

  if (membersOnly) {
    return (
      <div className="container mx-auto px-4 py-24 text-center">
        <Lock size={40} strokeWidth={1.5} className="mx-auto mb-4 text-primary" aria-hidden="true" />
        <h1 className="text-2xl font-bold text-primary">Article réservé aux membres</h1>
        <p className="mt-2 text-gray-600">Connectez-vous pour lire cet article.</p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href={`/login?redirect=/actualites/${encodeURIComponent(id)}`} className="rounded-lg bg-primary px-6 py-2.5 font-semibold text-white hover:bg-primary/90">
            Se connecter
          </Link>
          <Link href="/actualites" className="rounded-lg border border-primary px-6 py-2.5 font-semibold text-primary hover:bg-[#E8F3F1]">
            Toutes les actualités
          </Link>
        </div>
      </div>
    );
  }
  if (!article) notFound();

  const author = [article.authorProfile?.firstName, article.authorProfile?.lastName].filter(Boolean).join(" ");

  return (
    <article className="container mx-auto max-w-4xl px-4 py-10 xl:px-6">
      {article.published && <ViewTracker articleId={article.id} />}
      <Link href="/actualites" className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline">
        <ArrowLeft size={16} aria-hidden="true" /> Toutes les actualités
      </Link>

      <div className="mb-3 flex flex-wrap gap-2">
        <SectionBadge section={article.section} />
        {!article.published && (
          <span className="rounded-md bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-900">Brouillon, non visible du public</span>
        )}
      </div>
      <h1 className="text-3xl font-black leading-tight text-primary md:text-4xl">{article.title}</h1>
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-gray-700">
        {author && <span>Par {author}</span>}
        <ArticleMeta date={article.date ?? article.createdAt} views={article.views} />
      </div>

      <div className="my-8 h-56 overflow-hidden rounded-xl md:h-96">
        <ArticleCover imageUrl={article.imageUrl} section={article.section} />
      </div>

      {article.summary && <p className="mb-6 border-l-4 border-accent pl-4 text-lg text-gray-700">{article.summary}</p>}
      <div
        className="break-words leading-relaxed text-gray-800 [&_a]:text-primary [&_a]:underline [&_blockquote]:my-4 [&_blockquote]:border-l-4 [&_blockquote]:border-primary/30 [&_blockquote]:pl-4 [&_blockquote]:italic [&_h2]:mb-3 [&_h2]:mt-8 [&_h2]:text-2xl [&_h2]:font-bold [&_h3]:mb-2 [&_h3]:mt-6 [&_h3]:text-xl [&_h3]:font-bold [&_img]:my-4 [&_img]:max-w-full [&_img]:rounded-lg [&_ol]:mb-4 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:mb-4 [&_table]:my-4 [&_table]:w-full [&_td]:border [&_td]:border-gray-300 [&_td]:p-2 [&_ul]:mb-4 [&_ul]:list-disc [&_ul]:pl-6"
        dangerouslySetInnerHTML={{ __html: renderArticleHtml(article.content) }}
      />
    </article>
  );
}
