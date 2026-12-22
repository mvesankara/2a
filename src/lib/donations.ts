import { z } from "zod";

/**
 * Règles des dons faits depuis /don.
 *
 * Aucun prestataire de paiement en ligne n'est encore branché : la carte et PayPal sont affichés
 * comme « bientôt disponibles » et refusés côté serveur. Le virement fonctionne : on enregistre une
 * promesse de don avec une référence, que le bureau rapproche du virement reçu.
 */

export const DONATION_PRESETS_EUR = [10, 25, 50, 100] as const;
export const DONATION_DEFAULT_EUR = 50;
export const DONATION_MIN_EUR = 1;
export const DONATION_MAX_EUR = 10_000;

export const DONATION_FREQUENCIES = ["ponctuel", "mensuel"] as const;
export type DonationFrequency = (typeof DONATION_FREQUENCIES)[number];

export const DONATION_METHODS = ["carte", "paypal", "virement"] as const;
export type DonationMethod = (typeof DONATION_METHODS)[number];

export const DONATION_METHOD_LABELS: Record<DonationMethod, string> = {
  carte: "Carte bancaire",
  paypal: "PayPal",
  virement: "Virement bancaire",
};

/** Modes réellement utilisables. À étendre quand un prestataire (Stripe, PayPal…) sera intégré. */
export const AVAILABLE_DONATION_METHODS: readonly DonationMethod[] = ["virement"];

export function isMethodAvailable(method: DonationMethod): boolean {
  return AVAILABLE_DONATION_METHODS.includes(method);
}

export const DONATION_RATE_LIMIT = { max: 5, windowMinutes: 15 } as const;

/**
 * Convertit une saisie libre (« 50 », « 12,50 », « 1 000 € ») en centimes.
 * Renvoie null si la valeur n'est pas un montant valide à deux décimales maximum.
 */
export function parseAmountToCents(input: string | number): number | null {
  const raw = typeof input === "number" ? String(input) : input;
  const normalized = raw.replace(/[\s\u00a0\u202f€]/g, "").replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
  const cents = Math.round(Number(normalized) * 100);
  return Number.isSafeInteger(cents) ? cents : null;
}

export function amountError(cents: number | null): string | null {
  if (cents === null) return "Saisissez un montant valide (ex. 30 ou 12,50).";
  if (cents < DONATION_MIN_EUR * 100) return `Le montant minimum est de ${DONATION_MIN_EUR} €.`;
  if (cents > DONATION_MAX_EUR * 100) {
    return `Pour un don supérieur à ${formatEuros(DONATION_MAX_EUR * 100)}, contactez-nous directement.`;
  }
  return null;
}

export function formatEuros(cents: number): string {
  const hasCents = cents % 100 !== 0;
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

export const donationSchema = z
  .object({
    // Contrôle au niveau du champ : il s'exécute même si d'autres champs sont invalides.
    amount: z.union([z.string(), z.number()], { errorMap: () => ({ message: "Saisissez un montant." }) }).superRefine((v, ctx) => {
      const error = amountError(parseAmountToCents(v));
      if (error) ctx.addIssue({ code: z.ZodIssueCode.custom, message: error });
    }),
    frequency: z.enum(DONATION_FREQUENCIES, { errorMap: () => ({ message: "Choisissez un don ponctuel ou mensuel." }) }),
    method: z.enum(DONATION_METHODS, { errorMap: () => ({ message: "Choisissez un mode de paiement." }) }),
    name: z.string().trim().min(2, "Indiquez votre nom (2 caractères minimum).").max(100, "Nom trop long."),
    email: z.string().trim().toLowerCase().email("Adresse e-mail invalide.").max(254),
    wantsReceipt: z.boolean().default(false),
    receiptAddress: z.string().trim().max(300, "Adresse trop longue.").optional().default(""),
    consent: z.literal(true, { errorMap: () => ({ message: "Votre accord est nécessaire pour enregistrer le don." }) }),
    website: z.string().max(0).optional(),
  })
  .transform((d, ctx) => {
    const amountCents = parseAmountToCents(d.amount)!;
    if (d.wantsReceipt && d.receiptAddress.length < 10) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["receiptAddress"], message: "L'adresse postale est nécessaire pour établir le reçu fiscal." });
    }
    return { ...d, amountCents, receiptAddress: d.wantsReceipt ? d.receiptAddress : "" };
  });

export type DonationInput = z.input<typeof donationSchema>;
export type DonationField = "amount" | "frequency" | "method" | "name" | "email" | "receiptAddress" | "consent";

export function donationFieldErrors(error: z.ZodError): Partial<Record<DonationField, string>> {
  const out: Partial<Record<DonationField, string>> = {};
  for (const issue of error.issues) {
    const key = issue.path[0] as DonationField;
    if (key && !out[key]) out[key] = issue.message;
  }
  return out;
}

export interface BankDetails {
  holder: string;
  iban: string;
  bic: string | null;
}
