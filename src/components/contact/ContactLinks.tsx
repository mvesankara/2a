import Link from "next/link";
import { ChevronRight, CircleHelp, Handshake, Users } from "lucide-react";

const LINKS = [
  {
    href: "/contact?objet=partenariat#contact-form-title",
    Icon: Handshake,
    title: "Devenir partenaire",
    text: "Vous êtes une entreprise, une association ou une institution ? Construisons ensemble des actions à impact.",
  },
  {
    href: "/devenir-membre",
    Icon: Users,
    title: "Rejoindre l'association",
    text: "Envie de vous engager avec nous ? Découvrez les modalités d'adhésion.",
  },
  {
    href: "/faq",
    Icon: CircleHelp,
    title: "Questions fréquentes (FAQ)",
    text: "Retrouvez les réponses aux questions les plus courantes.",
  },
];

export default function ContactLinks() {
  return (
    <nav aria-label="Autres démarches" className="container mx-auto px-4 pb-10 xl:px-6">
      <ul className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {LINKS.map(({ href, Icon, title, text }) => (
          <li key={title}>
            <Link
              href={href}
              className="group flex h-full items-center gap-5 rounded-xl bg-gradient-to-r from-[#EEF5F8] to-[#F5F7FC] p-5 shadow-sm transition-shadow hover:shadow-md"
            >
              <Icon size={52} strokeWidth={1.5} className="flex-shrink-0 text-primary" aria-hidden="true" />
              <span className="flex-1">
                <span className="mb-1 block text-xl font-bold text-gray-900 group-hover:text-primary">{title}</span>
                <span className="block text-[15px] text-gray-700">{text}</span>
              </span>
              <ChevronRight size={26} className="flex-shrink-0 text-gray-900 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
