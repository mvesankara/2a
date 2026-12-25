import Link from "next/link";
import { BarChart3, FileText, ShieldCheck } from "lucide-react";

const ITEMS = [
  { Icon: ShieldCheck, title: "Un don en confiance", text: "Vos dons sont utilisés de manière transparente et responsable." },
  { Icon: FileText, title: "Reçu fiscal", text: "Sur demande, un reçu vous est transmis pour votre déclaration fiscale." },
  { Icon: BarChart3, title: "Un impact mesurable", text: "Suivez l'avancement de nos projets et les résultats obtenus.", href: "/projets" },
];

export default function DonationTrust() {
  return (
    <section aria-label="Nos engagements" className="container mx-auto px-4 pb-10 xl:px-6">
      <ul className="grid grid-cols-1 gap-6 rounded-2xl bg-[#F1F5F8] px-6 py-6 md:grid-cols-3 md:gap-0 md:divide-x md:divide-gray-300">
        {ITEMS.map(({ Icon, title, text, href }) => (
          <li key={title} className="flex items-start gap-5 md:px-8 md:first:pl-4">
            <Icon size={48} strokeWidth={1.6} className="flex-shrink-0 text-primary" aria-hidden="true" />
            <div>
              <h3 className="text-lg font-bold text-gray-900">
                {href ? <Link href={href} className="hover:underline">{title}</Link> : title}
              </h3>
              <p className="mt-1 text-gray-700">{text}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
