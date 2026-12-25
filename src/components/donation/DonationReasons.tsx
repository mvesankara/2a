import { GraduationCap, Leaf, Users } from "lucide-react";

const REASONS = [
  { Icon: GraduationCap, title: "Former et accompagner", text: "Renforcer les compétences et l'autonomie.", tile: "bg-[#E8F3F1] text-primary" },
  { Icon: Users, title: "Soutenir les plus vulnérables", text: "Apporter une aide concrète et solidaire.", tile: "bg-amber-50 text-accent" },
  { Icon: Leaf, title: "Développer des projets durables", text: "Contribuer à des initiatives locales à impact réel.", tile: "bg-emerald-50 text-emerald-700" },
];

export default function DonationReasons() {
  return (
    <section aria-labelledby="why-give-title">
      <h2 id="why-give-title" className="flex items-center gap-3 text-2xl font-bold text-gray-900 sm:text-3xl">
        <span aria-hidden="true" className="h-8 w-1.5 rounded-full bg-accent" />
        Pourquoi donner ?
      </h2>
      <p className="mt-3 leading-relaxed text-gray-700">
        Votre don nous permet de financer nos projets de formation, d&apos;entraide, d&apos;insertion et de développement
        local. Ensemble, nous créons des opportunités durables pour un avenir meilleur.
      </p>
      <ul className="mt-5 space-y-4">
        {REASONS.map(({ Icon, title, text, tile }) => (
          <li key={title} className="flex overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
            <span className={`flex w-24 flex-shrink-0 items-center justify-center ${tile}`} aria-hidden="true">
              <Icon size={40} strokeWidth={1.6} />
            </span>
            <span className="px-5 py-4">
              <span className="block text-lg font-bold text-gray-900">{title}</span>
              <span className="mt-0.5 block text-gray-700">{text}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
