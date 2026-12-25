import Image from "next/image";
import { ArrowDown, BarChart3, Calendar, Layers, Users } from "lucide-react";

interface AboutHistoryProps {
  stats: { members: number; projects: number; events: number; axes: number };
  imageSrc: string | null;
}

export default function AboutHistory({ stats, imageSrc }: AboutHistoryProps) {
  const items = [
    { icon: Users, value: stats.members, label: "Membres" },
    { icon: Layers, value: stats.projects, label: "Projets réalisés ou en cours" },
    { icon: Calendar, value: stats.events, label: "Événements organisés" },
    { icon: BarChart3, value: stats.axes, label: "Axes d'action principaux" },
  ].filter((item) => item.value > 0);

  return (
    <section className="container mx-auto px-4 py-9 xl:px-6">
      <div className="grid grid-cols-1 gap-8 border-b border-gray-200 pb-8 md:grid-cols-2 lg:grid-cols-[1.9fr_1fr_1.8fr]">
        <div className="md:col-span-2 lg:col-span-1">
          <h2 className="mb-4 flex items-center gap-4 text-2xl font-bold text-gray-900 md:text-3xl">
            <span className="h-8 w-1.5 rounded-full bg-accent" aria-hidden="true" />
            Notre histoire
          </h2>
          <div className="space-y-3 text-[15px] leading-relaxed text-gray-700">
            <p>
              <strong className="text-gray-900">2A – Acteurs de l&apos;Avenir</strong> est née de la volonté
              de mettre les compétences, le savoir et la solidarité au service du bien commun.
            </p>
            <p>
              Nous réunissons des personnes qui souhaitent apprendre, partager leurs expériences
              et réaliser ensemble des projets concrets dans les domaines du numérique, de la
              formation, de l&apos;insertion, de la solidarité et du développement communautaire.
            </p>
          </div>
          <a
            href="#axes"
            className="mt-5 inline-flex items-center gap-3 rounded-lg border-2 border-primary px-6 py-2 text-sm font-semibold text-primary transition-colors hover:bg-primary hover:text-white"
          >
            <ArrowDown size={18} aria-hidden="true" />
            Découvrir notre présentation
          </a>
        </div>

        <ul className="flex flex-col justify-center gap-5 lg:border-l lg:border-gray-200 lg:pl-8">
          {items.map(({ icon: Icon, value, label }) => (
            <li key={label} className="flex items-center gap-5">
              <Icon size={38} strokeWidth={1.75} className="flex-shrink-0 text-[#1E9B72]" aria-hidden="true" />
              <p>
                <span className="block text-2xl font-black leading-tight text-gray-900">{value}</span>
                <span className="text-sm text-gray-700">{label}</span>
              </p>
            </li>
          ))}
        </ul>

        <div className="relative min-h-[230px] overflow-hidden rounded-xl">
          {imageSrc ? (
            <Image
              src={imageSrc}
              alt="Des membres de l'association travaillent ensemble"
              fill
              sizes="(min-width: 1024px) 37vw, (min-width: 768px) 50vw, 100vw"
              className="object-cover"
            />
          ) : (
            <div className="flex h-full min-h-[230px] flex-col items-center justify-center gap-2 bg-gradient-to-br from-primary-light to-primary text-center text-sm text-white/80">
              <Users size={40} strokeWidth={1.5} aria-hidden="true" />
              <p>
                Photo à ajouter ici
                <br />
                <span className="text-xs">public/images/about-team.jpg</span>
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
