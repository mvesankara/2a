import { Calendar, Layers, Monitor, Newspaper, Puzzle } from "lucide-react";
import { cn } from "@/lib/utils";

export const SECTION_ICONS: Record<string, React.ElementType> = {
  projets: Layers,
  evenements: Calendar,
  vie_associative: Puzzle,
  formations: Monitor,
};

interface ArticleCoverProps {
  imageUrl: string | null;
  section: string;
  className?: string;
}

/** Illustration décorative : le titre de l'article est toujours affiché à côté. */
export default function ArticleCover({ imageUrl, section, className }: ArticleCoverProps) {
  if (imageUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={imageUrl} alt="" className={cn("h-full w-full object-cover", className)} />;
  }
  const Icon = SECTION_ICONS[section] ?? Newspaper;
  return (
    <div className={cn("flex h-full w-full items-center justify-center bg-gradient-to-br from-primary-light to-primary", className)}>
      <Icon size={44} strokeWidth={1.25} className="text-white/40" aria-hidden="true" />
    </div>
  );
}
