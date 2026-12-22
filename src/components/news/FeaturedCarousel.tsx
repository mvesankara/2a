"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, Star } from "lucide-react";
import ArticleCover from "./ArticleCover";
import { ArticleMeta, SectionBadge } from "./ArticleMeta";
import type { NewsArticle } from "./NewsCards";
import { cn } from "@/lib/utils";

const arrowCls =
  "absolute top-4 z-10 flex h-9 w-9 sm:top-[45%] sm:-translate-y-1/2 items-center justify-center rounded-full bg-white text-primary shadow transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";

export default function FeaturedCarousel({ articles }: { articles: NewsArticle[] }) {
  const [index, setIndex] = useState(0);
  const current = articles[index];
  const many = articles.length > 1;
  const move = (step: number) => setIndex((i) => (i + step + articles.length) % articles.length);

  return (
    <section aria-roledescription="carrousel" aria-label="À la une">
      <div className="relative min-h-[320px] overflow-hidden rounded-xl">
        <ArticleCover key={current.id} imageUrl={current.imageUrl} section={current.section} className="absolute inset-0 items-start pt-14" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#03202C] via-[#03202C]/60 to-transparent" />

        <span className="absolute left-5 top-4 z-10 inline-flex items-center gap-2 rounded-md bg-accent px-3 py-1.5 text-sm font-bold text-[#03202C]">
          <Star size={16} aria-hidden="true" /> À la une
        </span>

        {many && (
          <>
            <button type="button" onClick={() => move(-1)} aria-label="Article précédent" className={cn(arrowCls, "right-16 sm:left-3 sm:right-auto")}>
              <ChevronLeft size={20} />
            </button>
            <button type="button" onClick={() => move(1)} aria-label="Article suivant" className={cn(arrowCls, "right-4 sm:right-3")}>
              <ChevronRight size={20} />
            </button>
          </>
        )}

        <div aria-live="polite" className="relative flex min-h-[320px] flex-col items-start justify-end px-6 pb-5 pt-24 text-white sm:px-16">
          <SectionBadge section={current.section} className="mb-2" />
          <h2 className="text-xl font-bold leading-snug sm:text-2xl">{current.title}</h2>
          <p className="mt-1 line-clamp-2 max-w-md text-[15px] text-white/90">{current.summary}</p>
          <div className="mt-3 flex w-full flex-wrap items-center justify-between gap-3">
            <ArticleMeta date={current.date} views={current.views} />
            <Link
              href={`/actualites/${current.id}`}
              aria-label={`Lire l'article : ${current.title}`}
              className="inline-flex items-center gap-2 rounded-lg border-2 border-white px-4 py-1.5 text-sm font-semibold transition-colors hover:bg-white hover:text-[#03202C]"
            >
              Lire l&apos;article <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>

      {many && (
        <div className="mt-2 flex justify-center">
          {articles.map((article, i) => (
            <button
              key={article.id}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Afficher l'article ${i + 1} sur ${articles.length}`}
              aria-current={i === index}
              className="group p-1.5"
            >
              <span className={cn("block h-2 rounded-full transition-all", i === index ? "w-5 bg-accent" : "w-2 bg-gray-400 group-hover:bg-gray-600")} />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
