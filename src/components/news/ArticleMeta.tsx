import { Calendar, Eye } from "lucide-react";
import { formatArticleDate, sectionSingular } from "@/lib/articles";
import { cn } from "@/lib/utils";

export function SectionBadge({ section, className }: { section: string; className?: string }) {
  return (
    <span className={cn("inline-block rounded-md bg-[#DEDCFB] px-3 py-1 text-sm font-semibold text-[#2A2A9B]", className)}>
      {sectionSingular(section)}
    </span>
  );
}

export function ArticleMeta({ date, views, className }: { date: Date | null; views: number; className?: string }) {
  return (
    <div className={cn("flex flex-wrap items-center gap-x-5 gap-y-1 text-sm", className)}>
      {date && (
        <span className="inline-flex items-center gap-2">
          <Calendar size={17} aria-hidden="true" />
          <time dateTime={date.toISOString()}>{formatArticleDate(date)}</time>
        </span>
      )}
      <span className="inline-flex items-center gap-2">
        <Eye size={18} aria-hidden="true" />
        {views.toLocaleString("fr-FR")} {views > 1 ? "vues" : "vue"}
      </span>
    </div>
  );
}
