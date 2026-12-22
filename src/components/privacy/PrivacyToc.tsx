"use client";

import { useEffect, useState } from "react";
import { ChevronDown, ShieldCheck } from "lucide-react";
import { PRIVACY_SECTIONS, type PrivacySectionId } from "@/content/privacy";
import { cn } from "@/lib/utils";

/** Sommaire : la section en cours de lecture est mise en évidence pendant le défilement. */
export default function PrivacyToc() {
  const [active, setActive] = useState<PrivacySectionId>(PRIVACY_SECTIONS[0].id);

  useEffect(() => {
    const elements = PRIVACY_SECTIONS.map((s) => document.getElementById(s.id)).filter((e): e is HTMLElement => !!e);
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id as PrivacySectionId);
      },
      // Zone d'activation : sous l'en-tête fixe, dans le tiers supérieur de l'écran.
      { rootMargin: "-96px 0px -60% 0px" },
    );
    elements.forEach((e) => observer.observe(e));
    return () => observer.disconnect();
  }, []);

  const links = (
    <ol className="space-y-1">
      {PRIVACY_SECTIONS.map((s, i) => (
        <li key={s.id}>
          <a
            href={`#${s.id}`}
            onClick={() => setActive(s.id)}
            aria-current={active === s.id ? "location" : undefined}
            className={cn(
              "flex gap-2 rounded-lg border-l-4 px-3 py-2 text-[16px] transition-colors",
              active === s.id ? "border-primary bg-[#E8F3F1] font-bold text-primary" : "border-transparent text-gray-900 hover:bg-gray-50",
            )}
          >
            <span className="w-6 flex-shrink-0 text-right tabular-nums">{i + 1}.</span>
            {s.title}
          </a>
        </li>
      ))}
    </ol>
  );

  const title = (
    <span className="flex items-center gap-3 text-2xl font-bold text-gray-900">
      <ShieldCheck size={30} strokeWidth={1.75} className="text-primary" aria-hidden="true" /> Sommaire
    </span>
  );

  return (
    <nav aria-label="Sommaire de la politique de confidentialité">
      {/* Mobile : sommaire repliable pour ne pas repousser le texte. */}
      <details className="group rounded-2xl border border-gray-100 bg-white p-4 shadow-sm lg:hidden">
        <summary className="flex cursor-pointer list-none items-center justify-between [&::-webkit-details-marker]:hidden">
          {title}
          <ChevronDown size={22} className="transition-transform group-open:rotate-180" aria-hidden="true" />
        </summary>
        <div className="mt-3">{links}</div>
      </details>

      <div className="sticky top-24 hidden rounded-2xl border border-gray-100 bg-white p-4 shadow-sm lg:block">
        <p className="mb-3 px-1">{title}</p>
        {links}
      </div>
    </nav>
  );
}
