import Link from "next/link";
import { ChevronDown, ChevronUp } from "lucide-react";
import { paragraphs, parseAnswer, type FaqItem } from "@/lib/faq";
import { FAQ_ICONS } from "./FaqIcons";

function Answer({ text }: { text: string }) {
  return (
    <>
      {paragraphs(text).map((p, i) => (
        <p key={i} className="leading-relaxed text-gray-800 [&+p]:mt-3">
          {parseAnswer(p).map((part, j) =>
            part.type === "link" ? (
              <Link key={j} href={part.href} className="font-semibold text-primary underline underline-offset-2 hover:text-primary-light">
                {part.label}
              </Link>
            ) : (
              <span key={j}>{part.value}</span>
            ),
          )}
        </p>
      ))}
    </>
  );
}

/**
 * Accordéon en <details>/<summary> natifs : accessible au clavier et aux lecteurs d'écran,
 * fonctionne sans JavaScript, et le contenu reste indexable.
 */
export default function FaqList({ items, openFirst }: { items: FaqItem[]; openFirst: boolean }) {
  return (
    <ul className="space-y-3">
      {items.map((item, index) => {
        const Icon = FAQ_ICONS[item.icon];
        return (
          <li key={item.id} id={item.id} className="scroll-mt-28">
            <details
              open={openFirst && index === 0}
              className="group rounded-xl border-2 border-gray-200 bg-white transition-colors open:border-[#E8F3F1] open:bg-[#E8F3F1]"
            >
              <summary className="flex cursor-pointer list-none items-center gap-4 rounded-xl px-5 py-3 marker:hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden">
                <Icon size={26} strokeWidth={1.75} className="flex-shrink-0 text-primary group-open:hidden" aria-hidden="true" />
                <ChevronUp size={24} strokeWidth={2.5} className="hidden flex-shrink-0 text-gray-900 group-open:block" aria-hidden="true" />
                <h3 className="flex-1 text-lg font-bold text-gray-900 group-open:text-primary">{item.question}</h3>
                <ChevronDown size={24} strokeWidth={2.5} className="flex-shrink-0 text-gray-900 group-open:hidden" aria-hidden="true" />
              </summary>
              <div className="flex gap-5 px-5 pb-5 pt-1">
                <Icon size={48} strokeWidth={1.5} className="hidden flex-shrink-0 text-primary sm:block" aria-hidden="true" />
                <div className="min-w-0 sm:pl-1">
                  <Answer text={item.answer} />
                </div>
              </div>
            </details>
          </li>
        );
      })}
    </ul>
  );
}
