import { HandHeart, Laptop, Users } from "lucide-react";

export const AXES = [
  {
    icon: Laptop,
    title: "Formation & compétences",
    description: "Ateliers, formations et accompagnement au numérique et à la vie professionnelle.",
  },
  {
    icon: Users,
    title: "Projets communautaires",
    description: "Conception et réalisation de projets utiles (solidarité, environnement, numérique, etc.).",
  },
  {
    icon: HandHeart,
    title: "Entraide & développement",
    description: "Soutien aux personnes, aux familles et aux initiatives locales pour un impact durable.",
  },
];

export default function AboutAxes() {
  return (
    <section id="axes" className="container mx-auto scroll-mt-24 px-4 pb-8 xl:px-6">
      <h2 className="mb-5 text-center text-2xl font-bold text-gray-900 md:text-3xl">Nos axes d&apos;action</h2>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {AXES.map(({ icon: Icon, title, description }) => (
          <div
            key={title}
            className="flex items-center gap-6 rounded-xl bg-gradient-to-r from-[#E8F3F1] to-[#F1F4FB] px-7 py-5"
          >
            <Icon size={52} strokeWidth={1.5} className="flex-shrink-0 text-[#1B7F6B]" aria-hidden="true" />
            <div>
              <h3 className="mb-1 text-lg font-bold text-gray-900">{title}</h3>
              <p className="text-sm leading-relaxed text-gray-700">{description}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
