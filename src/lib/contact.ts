import { z } from "zod";

export const CONTACT_SUBJECTS = [
  { value: "question", label: "Question générale" },
  { value: "projet", label: "Proposition de projet" },
  { value: "partenariat", label: "Partenariat" },
  { value: "adhesion", label: "Adhésion et bénévolat" },
  { value: "don", label: "Don et soutien" },
  { value: "presse", label: "Presse et médias" },
  { value: "donnees", label: "Données personnelles (RGPD)" },
  { value: "autre", label: "Autre" },
] as const;

export type ContactSubject = (typeof CONTACT_SUBJECTS)[number]["value"];

export const CONTACT_MESSAGE_MAX = 1000;

export const contactSchema = z.object({
  subject: z.enum(CONTACT_SUBJECTS.map((s) => s.value) as [ContactSubject, ...ContactSubject[]], {
    errorMap: () => ({ message: "Choisissez un sujet." }),
  }),
  name: z.string().trim().min(2, "Indiquez votre nom (2 caractères minimum).").max(100, "100 caractères maximum."),
  email: z.string().trim().toLowerCase().email("Adresse e-mail invalide.").max(200, "Adresse e-mail trop longue."),
  message: z
    .string()
    .trim()
    .min(10, "Votre message doit contenir au moins 10 caractères.")
    .max(CONTACT_MESSAGE_MAX, `${CONTACT_MESSAGE_MAX} caractères maximum.`),
  consent: z.literal(true, { errorMap: () => ({ message: "Votre accord est nécessaire pour traiter la demande." }) }),
  website: z.string().max(0).optional(),
});

export type ContactInput = z.input<typeof contactSchema>;
export type ContactField = "subject" | "name" | "email" | "message" | "consent";

export function contactFieldErrors(error: z.ZodError): Partial<Record<ContactField, string>> {
  const errors: Partial<Record<ContactField, string>> = {};
  for (const issue of error.issues) {
    const field = issue.path[0] as ContactField;
    if (field && !errors[field]) errors[field] = issue.message;
  }
  return errors;
}

export function subjectLabel(value: string): string {
  return CONTACT_SUBJECTS.find((s) => s.value === value)?.label ?? value;
}

export function isContactSubject(value: string | undefined): value is ContactSubject {
  return CONTACT_SUBJECTS.some((s) => s.value === value);
}

export const CONTACT_RATE_LIMIT = { max: 3, windowMinutes: 15 };

/** Première adresse de X-Forwarded-For : fiable seulement derrière un proxy qui écrase cet en-tête. */
export function clientIp(headers: Headers): string | null {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || headers.get("x-real-ip") || null;
}
