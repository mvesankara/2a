import Image from "next/image";
import Link from "next/link";
import { ChevronRight, MapPin } from "lucide-react";
import { ASSOCIATION_LOCATIONS } from "@/lib/association";

interface PageHeroProps {
  title: string;
  breadcrumb: string;
  description: string;
  imageSrc: string | null;
}

export default function PageHero({ title, breadcrumb, description, imageSrc }: PageHeroProps) {
  return (
    <section className="relative overflow-hidden bg-gradient-to-r from-[#03202C] via-[#06343D] to-primary text-white">
      <div className="absolute inset-y-0 right-0 hidden w-[58%] md:block [clip-path:polygon(0_0,17%_45%,2%_100%,100%_100%,100%_0)]">
        {imageSrc ? (
          <Image src={imageSrc} alt="" fill priority sizes="58vw" className="object-cover" />
        ) : (
          <div className="h-full bg-gradient-to-br from-primary-light to-primary" />
        )}
      </div>

      <div className="container relative mx-auto px-4 py-8 md:py-10 xl:px-6">
        <nav aria-label="Fil d'Ariane">
          <ol className="flex items-center gap-3 text-sm text-white/75">
            <li>
              <Link href="/" className="transition-colors hover:text-white">Accueil</Link>
            </li>
            <li aria-hidden="true"><ChevronRight size={14} /></li>
            <li aria-current="page">{breadcrumb}</li>
          </ol>
        </nav>

        <div className="mt-4 md:max-w-[44%]">
          <h1 className="text-4xl font-black leading-tight md:text-5xl">{title}</h1>
          <div className="mb-4 mt-3 h-1 w-16 rounded-full bg-accent" />
          <p className="text-base leading-relaxed text-white/90 md:text-lg">
            {description}
          </p>
        </div>

        <p className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#0B3F4F]/90 px-4 py-2 text-sm font-semibold md:absolute md:right-4 md:top-8 md:mt-0 xl:right-6">
          <MapPin size={18} aria-hidden="true" />
          {ASSOCIATION_LOCATIONS.map(({ city }) => city).join(" et ")}
        </p>
      </div>
    </section>
  );
}
