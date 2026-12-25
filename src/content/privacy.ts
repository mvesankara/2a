/**
 * Métadonnées de la politique de confidentialité.
 * Mettre à jour PRIVACY_UPDATED_AT à chaque modification du texte (src/components/privacy/PrivacyContent.tsx).
 */

export const PRIVACY_UPDATED_AT = "2026-12-23";

export const PRIVACY_SECTIONS = [
  { id: "introduction", title: "Introduction" },
  { id: "donnees-collectees", title: "Données collectées" },
  { id: "finalites", title: "Finalités d'utilisation" },
  { id: "base-legale", title: "Base légale" },
  { id: "conservation", title: "Conservation des données" },
  { id: "partage", title: "Partage des données" },
  { id: "securite", title: "Sécurité des données" },
  { id: "droits", title: "Vos droits" },
  { id: "cookies", title: "Cookies" },
  { id: "contact", title: "Contact" },
] as const;

export type PrivacySectionId = (typeof PRIVACY_SECTIONS)[number]["id"];

export function sectionNumber(id: PrivacySectionId): number {
  return PRIVACY_SECTIONS.findIndex((s) => s.id === id) + 1;
}
