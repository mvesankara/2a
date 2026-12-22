import { Clock, Mail, MapPin, Phone, Share2 } from "lucide-react";
import { ASSOCIATION_LOCATIONS, CONTACT_EMAIL, CONTACT_PHONE, SOCIAL_LINKS } from "@/lib/association";
import { SOCIAL_STYLES } from "@/components/layout/SocialIcons";

export default function ContactAside() {
  return (
    <div className="grid content-start gap-6 md:grid-cols-2 lg:grid-cols-1">
      <section aria-labelledby="coords-title" className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 id="coords-title" className="mb-4 flex items-center gap-4 text-2xl font-bold text-gray-900">
          <MapPin size={32} strokeWidth={1.75} className="text-primary" aria-hidden="true" /> Nos coordonnées
        </h2>
        <ul className="space-y-3 pl-3 text-lg text-gray-900">
          <li className="flex items-center gap-4">
            <MapPin size={26} strokeWidth={1.75} className="flex-shrink-0 text-primary" aria-hidden="true" />
            {ASSOCIATION_LOCATIONS.map(({ city }) => city).join(" et ")}
          </li>
          <li className="flex items-center gap-4">
            <Mail size={26} strokeWidth={1.75} className="flex-shrink-0 text-primary" aria-hidden="true" />
            <a href={`mailto:${CONTACT_EMAIL}`} className="break-all hover:text-primary hover:underline">{CONTACT_EMAIL}</a>
          </li>
          <li className="flex items-center gap-4">
            <Phone size={26} strokeWidth={1.75} className="flex-shrink-0 text-primary" aria-hidden="true" />
            <a href={`tel:${CONTACT_PHONE.replace(/\s/g, "")}`} className="hover:text-primary hover:underline">{CONTACT_PHONE}</a>
          </li>
        </ul>

        <div className="mt-5 border-t border-gray-200 pt-5">
          <h2 className="mb-4 flex items-center gap-4 pl-3 text-2xl font-bold text-gray-900">
            <Share2 size={28} strokeWidth={1.75} className="text-primary" aria-hidden="true" /> Suivez-nous
          </h2>
          <ul className="flex flex-wrap gap-3 pl-3 sm:gap-4 sm:pl-[4.25rem]">
            {SOCIAL_LINKS.map(({ name, href }) => {
              const { Icon, bg } = SOCIAL_STYLES[name];
              return (
                <li key={name}>
                  <a
                    href={href} target="_blank" rel="noopener noreferrer"
                    aria-label={`${name} (nouvel onglet)`}
                    className={`flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-lg text-white transition-transform hover:scale-105 ${bg}`}
                  >
                    <Icon size={26} aria-hidden="true" />
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section aria-labelledby="delay-title" className="relative overflow-hidden rounded-xl bg-gradient-to-r from-[#E3F3EC] to-[#EEF7F2] p-6 shadow-sm">
        <h2 id="delay-title" className="mb-3 flex items-center gap-4 text-2xl font-bold text-gray-900">
          <Clock size={32} strokeWidth={2} className="text-[#178A4C]" aria-hidden="true" /> Délais de réponse
        </h2>
        <p className="max-w-[70%] pl-12 text-lg text-gray-900">Nous vous répondons généralement sous 48 h (jours ouvrés).</p>
        <svg viewBox="0 0 100 100" className="absolute -right-2 bottom-0 h-28 w-28 text-[#3EAF68]" aria-hidden="true">
          <circle cx="55" cy="50" r="40" fill="currentColor" opacity="0.18" />
          <circle cx="55" cy="50" r="28" fill="none" stroke="currentColor" strokeWidth="5" opacity="0.55" />
          <path d="M42 50l10 10 20-22" fill="none" stroke="#178A4C" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </section>
    </div>
  );
}
