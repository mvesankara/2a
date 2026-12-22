import Link from "next/link";
import ArticleCover from "./ArticleCover";
import { ArticleMeta, SectionBadge } from "./ArticleMeta";

export interface NewsArticle {
  id: string;
  title: string;
  summary: string;
  section: string;
  imageUrl: string | null;
  views: number;
  date: Date | null;
}

const cardLink =
  "after:absolute after:inset-0 after:rounded-xl hover:text-primary focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-primary";

export function SideNewsCard({ article }: { article: NewsArticle }) {
  return (
    <article className="relative flex min-h-[150px] flex-1 overflow-hidden rounded-xl border border-gray-200 bg-white transition-shadow hover:shadow-md">
      <div className="w-1/3 flex-shrink-0">
        <ArticleCover imageUrl={article.imageUrl} section={article.section} />
      </div>
      <div className="flex min-w-0 flex-col items-start justify-center gap-1.5 p-3">
        <SectionBadge section={article.section} />
        <h3 className="line-clamp-2 flex-shrink-0 font-bold leading-snug text-gray-900">
          <Link href={`/actualites/${article.id}`} className={cardLink}>{article.title}</Link>
        </h3>
        <ArticleMeta date={article.date} views={article.views} className="gap-x-3 text-[13px] text-gray-700" />
      </div>
    </article>
  );
}

export function NewsCard({ article }: { article: NewsArticle }) {
  return (
    <article className="relative flex flex-col overflow-hidden rounded-xl border border-gray-200 bg-white transition-shadow hover:shadow-md">
      <div className="h-32">
        <ArticleCover imageUrl={article.imageUrl} section={article.section} />
      </div>
      <div className="flex flex-1 flex-col px-5 pb-4">
        <SectionBadge section={article.section} className="-mt-5 mb-2 self-start" />
        <h3 className="mb-3 line-clamp-3 text-lg font-bold leading-snug text-gray-900">
          <Link href={`/actualites/${article.id}`} className={cardLink}>{article.title}</Link>
        </h3>
        <ArticleMeta date={article.date} views={article.views} className="mt-auto text-[13px] text-gray-700" />
      </div>
    </article>
  );
}
