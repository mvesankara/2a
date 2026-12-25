import { Check, Eye, Gem, Target } from "lucide-react";

const VALUES = ["Intégrité", "Entraide", "Responsabilité", "Excellence", "Simplicité", "Impact durable"];

export default function AboutIntro() {
  return (
    <section aria-label="Mission, vision et valeurs" className="container mx-auto px-4 pt-6 xl:px-6">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="flex gap-5 rounded-xl bg-[#E8F3F1] p-6">
          <Target size={48} strokeWidth={1.75} className="flex-shrink-0 text-primary" aria-hidden="true" />
          <div>
            <h2 className="mb-2 text-xl font-bold text-gray-900">Notre mission</h2>
            <p className="text-[15px] leading-relaxed text-gray-700">
              Développer les compétences, encourager l&apos;entraide et conduire des projets
              utiles et durables pour un impact réel.
            </p>
          </div>
        </div>

        <div className="flex gap-5 rounded-xl bg-[#E8F1FC] p-6">
          <Eye size={48} strokeWidth={1.75} className="flex-shrink-0 text-[#1B5E7B]" aria-hidden="true" />
          <div>
            <h2 className="mb-2 text-xl font-bold text-gray-900">Notre vision</h2>
            <p className="text-[15px] leading-relaxed text-gray-700">
              Des personnes formées, responsables et solidaires, actrices d&apos;un avenir
              meilleur dans leur milieu de vie.
            </p>
          </div>
        </div>

        <div className="flex gap-5 rounded-xl bg-[#FDF6E8] p-6">
          <Gem size={48} strokeWidth={1.75} className="flex-shrink-0 text-[#B27C0A]" aria-hidden="true" />
          <div className="flex-1">
            <h2 className="mb-2 text-xl font-bold text-gray-900">Nos valeurs</h2>
            <ul className="grid grid-flow-col grid-rows-3 gap-x-4 gap-y-1 lg:grid-flow-row lg:grid-rows-none xl:grid-flow-col xl:grid-rows-3 text-[15px] text-gray-700">
              {VALUES.map((value) => (
                <li key={value} className="flex items-center gap-2">
                  <Check size={16} strokeWidth={2.5} className="flex-shrink-0 text-[#B27C0A]" aria-hidden="true" />
                  {value}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
