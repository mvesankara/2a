/**
 * Logique de la FAQ : catégories, recherche, découpage des liens dans les réponses.
 * Le contenu lui-même est dans src/content/faq.ts.
 */

export const FAQ_CATEGORIES = [
  { slug: "adhesion", label: "Adhésion & compte" },
  { slug: "participation", label: "Participation & bénévolat" },
  { slug: "cotisations", label: "Cotisations & dons" },
  { slug: "projets", label: "Projets & activités" },
  { slug: "evenements", label: "Événements" },
  { slug: "plateforme", label: "Utilisation de la plateforme" },
] as const;

export type FaqCategory = (typeof FAQ_CATEGORIES)[number]["slug"];

export type FaqIcon =
  | "users" | "user-plus" | "coins" | "rocket" | "heart" | "calendar" | "laptop"
  | "handshake" | "mail" | "folder" | "shield" | "bell" | "key" | "clock" | "receipt" | "map" | "lightbulb" | "chart";

export interface FaqItem {
  /** Identifiant stable, utilisé comme ancre (#id) : ne pas le modifier une fois publié. */
  id: string;
  category: FaqCategory;
  icon: FaqIcon;
  question: string;
  /** Paragraphes séparés par une ligne vide. Liens internes au format [texte](/chemin). */
  answer: string;
}

export const FAQ_QUERY_MAX = 100;

export function isFaqCategory(value: unknown): value is FaqCategory {
  return typeof value === "string" && FAQ_CATEGORIES.some((c) => c.slug === value);
}

export function categoryLabel(slug: FaqCategory): string {
  return FAQ_CATEGORIES.find((c) => c.slug === slug)!.label;
}

/** Minuscules sans accents, pour une recherche tolérante (« adhesion » trouve « Adhésion »). */
export function normalize(text: string): string {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

const LINK = /\[([^\]]+)\]\((\/[^)\s]*)\)/g;

/** Texte brut d'une réponse (liens remplacés par leur libellé), pour la recherche et les données structurées. */
export function answerText(answer: string): string {
  return answer.replace(LINK, "$1");
}

export type AnswerPart = { type: "text"; value: string } | { type: "link"; label: string; href: string };

/**
 * Découpe un paragraphe en texte et liens. Seuls les chemins internes (« /… », hors « // ») deviennent des liens :
 * le contenu ne peut pas pointer vers un site externe par inadvertance.
 */
export function parseAnswer(paragraph: string): AnswerPart[] {
  const parts: AnswerPart[] = [];
  let last = 0;
  for (const m of paragraph.matchAll(LINK)) {
    if (m.index! > last) parts.push({ type: "text", value: paragraph.slice(last, m.index) });
    if (m[2].startsWith("//")) parts.push({ type: "text", value: m[1] });
    else parts.push({ type: "link", label: m[1], href: m[2] });
    last = m.index! + m[0].length;
  }
  if (last < paragraph.length) parts.push({ type: "text", value: paragraph.slice(last) });
  return parts;
}

export function paragraphs(answer: string): string[] {
  return answer.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
}

/** Questions dont l'intitulé, la réponse ou la catégorie contiennent tous les mots recherchés. */
export function searchFaq(items: readonly FaqItem[], query: string, category?: FaqCategory): FaqItem[] {
  const terms = normalize(query.slice(0, FAQ_QUERY_MAX)).split(/[^a-z0-9]+/).filter((t) => t.length >= 2);
  return items.filter((item) => {
    if (category && item.category !== category) return false;
    if (terms.length === 0) return true;
    const haystack = normalize(`${item.question} ${answerText(item.answer)} ${categoryLabel(item.category)}`);
    return terms.every((t) => haystack.includes(t));
  });
}

export function countByCategory(items: readonly FaqItem[]): Record<FaqCategory, number> {
  const counts = Object.fromEntries(FAQ_CATEGORIES.map((c) => [c.slug, 0])) as Record<FaqCategory, number>;
  for (const item of items) counts[item.category]++;
  return counts;
}

/** Données structurées schema.org (FAQPage) pour les moteurs de recherche. */
export function faqJsonLd(items: readonly FaqItem[]): string {
  const data = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((i) => ({
      "@type": "Question",
      name: i.question,
      acceptedAnswer: { "@type": "Answer", text: paragraphs(answerText(i.answer)).join("\n\n") },
    })),
  };
  // Empêche toute fermeture prématurée de la balise <script> qui contient ce JSON.
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
