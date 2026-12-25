import { z } from "zod";

export const PAYMENT_TYPES = ["contribution", "evenement", "cotisation", "don"] as const;
export type PaymentType = (typeof PAYMENT_TYPES)[number];

export const PAYMENT_TYPE_LABELS: Record<PaymentType, string> = {
  contribution: "Contribution",
  evenement: "Événement",
  cotisation: "Cotisation",
  don: "Don",
};

export const PAYMENT_STATUSES = ["valide", "en_attente", "echoue"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  valide: "Validé",
  en_attente: "En attente",
  echoue: "Échoué",
};

export const createPaymentSchema = z.object({
  label: z.string().trim().min(1, "Le libellé est requis").max(200),
  type: z.enum(PAYMENT_TYPES),
  amount: z.coerce.number().positive("Le montant doit être supérieur à 0").max(1_000_000),
  relatedEntityId: z.string().trim().max(100).optional().nullable(),
  relatedEntityType: z.enum(["project", "event"]).optional().nullable(),
  paymentMethodId: z.string().trim().min(1).optional().nullable(),
});

export const addPaymentMethodSchema = z.object({
  brand: z.enum(["visa", "mastercard"]),
  last4: z.string().trim().regex(/^\d{4}$/, "4 chiffres requis"),
  expMonth: z.coerce.number().int().min(1).max(12),
  expYear: z.coerce.number().int().min(new Date().getFullYear()).max(new Date().getFullYear() + 20),
  makeDefault: z.boolean().optional().default(false),
});

/** Carte arrivée à expiration (mois/année strictement passés par rapport à 'now'). */
export function isCardExpired(method: { expMonth: number; expYear: number }, now: Date): boolean {
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  return method.expYear < currentYear || (method.expYear === currentYear && method.expMonth < currentMonth);
}

export interface PaymentStatsInput {
  amount: number;
  status: string;
  paidAt: Date | null;
}

export function computePaymentStats(payments: PaymentStatsInput[]) {
  const totalPaid = payments
    .filter((p) => p.status === "valide")
    .reduce((sum, p) => sum + p.amount, 0);
  const pendingCount = payments.filter((p) => p.status === "en_attente").length;
  const validatedCount = payments.filter((p) => p.status === "valide").length;

  return { totalPaid, pendingCount, validatedCount };
}
