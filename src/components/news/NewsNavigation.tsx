import Link from "next/link";
import { ChevronLeft, ChevronRight, Folder, Newspaper } from "lucide-react";
import { ARTICLE_SECTIONS, newsHref } from "@/lib/articles";
import { SECTION_ICONS } from "./ArticleCover";
import { cn } from "@/lib/utils";

const ALL = { value: "toutes", slug: null, label: "Toutes les actualités" };

export function NewsTabs({ activeSlug }: { activeSlug: string | null }) {
  return (
    <nav aria-label="Rubriques" className="overflow-x-auto border-b border-gray-200">
      <ul className="flex min-w-max gap-2">
        {[ALL, ...ARTICLE_SECTIONS].map(({ value, slug, label }) => {
          const Icon = SECTION_ICONS[value] ?? Newspaper;
          const active = slug === activeSlug;
          return (
            <li key={value}>
              <Link
                href={newsHref(slug)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-t-lg border-b-4 px-5 py-2.5 transition-colors",
                  active
                    ? "border-primary bg-[#E8F3F1] font-bold text-primary"
                    : "border-transparent text-gray-900 hover:bg-gray-50 hover:text-primary"
                )}
              >
                <Icon size={22} strokeWidth={1.75} aria-hidden="true" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function NewsCategories({ activeSlug, counts }: { activeSlug: string | null; counts: Record<string, number> }) {
  const total = Object.values(counts).reduce((sum, n) => sum + n, 0);
  return (
    <section aria-labelledby="news-categories" className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <h2 id="news-categories" className="mb-3 flex items-center gap-4 text-xl font-bold text-gray-900">
        <Folder size={24} strokeWidth={1.75} className="text-primary" aria-hidden="true" /> Catégories
      </h2>
      <ul className="space-y-1">
        {[ALL, ...ARTICLE_SECTIONS].map(({ value, slug, label }) => {
          const active = slug === activeSlug;
          return (
            <li key={value}>
              <Link
                href={newsHref(slug)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center justify-between border-l-4 px-4 py-2 font-medium transition-colors",
                  active ? "border-primary bg-[#E8F3F1] font-bold text-primary" : "border-transparent text-gray-900 hover:bg-gray-50"
                )}
              >
                {label}
                <span className={cn("min-w-8 rounded-full px-2 py-0.5 text-center text-sm font-bold", active ? "bg-accent text-[#03202C]" : "bg-gray-100 text-gray-900")}>
                  {slug ? (counts[value] ?? 0) : total}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function NewsPagination({ activeSlug, page, pageCount }: { activeSlug: string | null; page: number; pageCount: number }) {
  if (pageCount <= 1) return null;
  const linkCls = "inline-flex items-center gap-1 rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-primary hover:bg-[#E8F3F1]";
  return (
    <nav aria-label="Pagination" className="mt-8 flex items-center justify-center gap-4">
      {page > 1 && (
        <Link href={newsHref(activeSlug, page - 1)} className={linkCls}>
          <ChevronLeft size={16} aria-hidden="true" /> Précédent
        </Link>
      )}
      <span className="text-sm text-gray-600">Page {page} sur {pageCount}</span>
      {page < pageCount && (
        <Link href={newsHref(activeSlug, page + 1)} className={linkCls}>
          Suivant <ChevronRight size={16} aria-hidden="true" />
        </Link>
      )}
    </nav>
  );
}
