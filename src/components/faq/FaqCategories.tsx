import Link from "next/link";
import { FAQ_CATEGORIES, type FaqCategory } from "@/lib/faq";
import { cn } from "@/lib/utils";
import { CATEGORY_ICONS } from "./FaqIcons";

interface Props {
  active: FaqCategory | null;
  counts: Record<FaqCategory, number>;
  total: number;
}

export default function FaqCategories({ active, counts, total }: Props) {
  const AllIcon = CATEGORY_ICONS.all;
  const entries = [
    { slug: null, label: "Toutes les questions", count: total, href: "/faq" },
    ...FAQ_CATEGORIES.map((c) => ({ slug: c.slug, label: c.label, count: counts[c.slug], href: `/faq?categorie=${c.slug}` })),
  ];

  return (
    <nav aria-labelledby="faq-categories-title" className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
      <h2 id="faq-categories-title" className="mb-3 flex items-center gap-3 px-2 text-2xl font-bold text-gray-900">
        <AllIcon size={30} strokeWidth={1.75} className="text-primary" aria-hidden="true" /> Catégories
      </h2>
      <ul className="space-y-1">
        {entries.map(({ slug, label, count, href }) => {
          const isActive = active === slug;
          const Icon = slug ? CATEGORY_ICONS[slug] : null;
          return (
            <li key={label}>
              <Link
                href={href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-lg border-l-4 px-3 py-2.5 text-[17px] transition-colors",
                  isActive ? "border-primary bg-[#E8F3F1] font-bold text-primary" : "border-transparent text-gray-900 hover:bg-gray-50",
                )}
              >
                {Icon && <Icon size={22} strokeWidth={1.75} className="flex-shrink-0 text-primary" aria-hidden="true" />}
                <span className={cn("flex-1", !Icon && "pl-5")}>{label}</span>
                <span
                  className={cn(
                    "min-w-[30px] rounded-full px-2 py-0.5 text-center text-sm font-bold",
                    isActive ? "bg-accent text-white" : "bg-gray-100 text-gray-800",
                  )}
                >
                  <span className="sr-only">(</span>{count}<span className="sr-only"> questions)</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
