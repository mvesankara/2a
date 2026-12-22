import { randomInt } from "crypto";
import type { BankDetails } from "./donations";

/** Fonctions serveur des dons (crypto, variables d'environnement) : jamais importées côté navigateur. */

const REFERENCE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // sans 0/O ni 1/I, pour être dicté sans erreur

/** Référence courte à reporter dans le libellé du virement, ex. « DON-7KQ4M2XA ». */
export function generateDonationReference(): string {
  let code = "";
  for (let i = 0; i < 8; i++) code += REFERENCE_ALPHABET[randomInt(REFERENCE_ALPHABET.length)];
  return `DON-${code}`;
}

/**
 * Coordonnées bancaires lues dans l'environnement (DONATION_IBAN, DONATION_BIC, DONATION_ACCOUNT_HOLDER).
 * Jamais codées en dur : un IBAN erroné ferait partir de l'argent au mauvais endroit.
 */
export function bankDetailsFromEnv(env: Record<string, string | undefined> = process.env): BankDetails | null {
  const iban = env.DONATION_IBAN?.replace(/\s+/g, "").toUpperCase();
  if (!iban || !/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(iban)) return null;
  return {
    holder: env.DONATION_ACCOUNT_HOLDER?.trim() || "2A – Acteurs de l'Avenir",
    iban: iban.replace(/(.{4})/g, "$1 ").trim(),
    bic: env.DONATION_BIC?.trim() || null,
  };
}
