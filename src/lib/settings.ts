import { z } from "zod";

export const LOCALES = ["fr", "en"] as const;
export const THEME_PREFERENCES = ["clair", "sombre", "systeme"] as const;

export const updateAccountSchema = z.object({
  firstName: z.string().trim().min(1, "Le prénom est requis").max(100).optional(),
  lastName: z.string().trim().min(1, "Le nom est requis").max(100).optional(),
  phone: z.string().trim().max(30).optional().nullable(),
  jobTitle: z.string().trim().max(150).optional().nullable(),
  personalDescription: z.string().trim().max(500).optional().nullable(),
  country: z.string().trim().max(100).optional().nullable(),
  city: z.string().trim().max(100).optional().nullable(),
});

export const updatePreferencesSchema = z.object({
  locale: z.enum(LOCALES).optional(),
  themePreference: z.enum(THEME_PREFERENCES).optional(),
});

export const toggleTwoFactorSchema = z.object({
  enabled: z.boolean(),
});

export function membershipStatusLabel(status: string): string {
  if (status === "approved") return "Membre actif";
  if (status === "pending") return "En attente de validation";
  return "Inactif";
}
