import { z } from "zod";

export type EventStatus = "a_venir" | "en_cours" | "passe";

export const EVENT_MANAGER_ROLES = ["administrateur", "membre_bureau"] as const;

export function canManageEvents(role: string | null | undefined): boolean {
  return Boolean(role && (EVENT_MANAGER_ROLES as readonly string[]).includes(role));
}

export const EVENT_VISIBILITY_VALUES = ["public", "membres", "prive"] as const;

export const createEventSchema = z.object({
  title: z.string().trim().min(1, "Le titre est requis").max(200),
  description: z.string().trim().max(2000).optional(),
  location: z.string().trim().max(200).optional(),
  category: z.string().trim().max(100).optional(),
  format: z.enum(["presentiel", "virtuel", "hybride"]).optional().default("presentiel"),
  startDate: z.string().datetime({ message: "Date de début invalide" }),
  endDate: z.string().datetime({ message: "Date de fin invalide" }).optional().nullable(),
  capacity: z.coerce.number().int().positive().max(100000).optional().nullable(),
  imageUrl: z.string().trim().url().max(2000).optional().nullable(),
  isFeatured: z.boolean().optional().default(false),
  visibility: z.enum(EVENT_VISIBILITY_VALUES).optional().default("public"),
  allowRegistrations: z.boolean().optional().default(true),
  isPublished: z.boolean().optional().default(false),
  notifyMembers: z.boolean().optional().default(false),
  schedule: z
    .array(
      z.object({
        startTime: z.string().trim().min(1).max(10),
        endTime: z.string().trim().max(10).optional().nullable(),
        title: z.string().trim().min(1).max(200),
      })
    )
    .max(50)
    .optional()
    .default([]),
});

/** Statut temporel d'un événement, dérivé de ses dates (jamais stocké, pour éviter toute incohérence). */
export function computeEventStatus(
  event: { startDate: Date; endDate: Date | null },
  now: Date
): EventStatus {
  const end = event.endDate ?? event.startDate;
  if (now < event.startDate) return "a_venir";
  if (now > end) return "passe";
  return "en_cours";
}

export interface RegistrationCheckResult {
  allowed: boolean;
  reason?: "event_ended" | "already_registered" | "full";
}

/** Vérifie si un profil peut s'inscrire à un événement (hors vérification d'existence en base). */
export function canRegisterForEvent(params: {
  event: { startDate: Date; endDate: Date | null; capacity: number | null };
  registeredCount: number;
  currentStatus: string | null | undefined;
  now: Date;
}): RegistrationCheckResult {
  const { event, registeredCount, currentStatus, now } = params;

  const end = event.endDate ?? event.startDate;
  if (now > end) return { allowed: false, reason: "event_ended" };

  if (currentStatus === "inscrit") return { allowed: false, reason: "already_registered" };

  if (event.capacity !== null && registeredCount >= event.capacity) {
    return { allowed: false, reason: "full" };
  }

  return { allowed: true };
}
