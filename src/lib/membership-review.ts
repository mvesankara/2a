import { z } from "zod";

/**
 * Règles du back-office d'adhésion.
 * Tout ce qui décide « qui peut faire quoi » est ici, sans accès base, pour être testé unitairement.
 */

export const MEMBER_ROLES = ["adherent", "sympathisant", "membre_bureau", "administrateur"] as const;
export type MemberRole = (typeof MEMBER_ROLES)[number];

export const MEMBER_STATUSES = ["pending", "approved", "rejected"] as const;
export type MemberStatus = (typeof MEMBER_STATUSES)[number];

/** Rôles autorisés à examiner les demandes d'adhésion. */
export const MEMBERSHIP_REVIEWER_ROLES: readonly MemberRole[] = ["administrateur", "membre_bureau"];
/** Rôles que seul un administrateur peut attribuer (ou retirer). */
export const ELEVATED_ROLES: readonly MemberRole[] = ["administrateur", "membre_bureau"];

export const ROLE_LABELS: Record<MemberRole, string> = {
  adherent: "Adhérent",
  sympathisant: "Sympathisant",
  membre_bureau: "Membre du bureau",
  administrateur: "Administrateur",
};

export const STATUS_LABELS: Record<MemberStatus, string> = {
  pending: "En attente",
  approved: "Validé",
  rejected: "Refusé",
};

export const REJECTION_REASON_MIN = 5;
export const REJECTION_REASON_MAX = 500;
export const MEMBERS_PER_PAGE = 20;

export function canReviewMemberships(role: string | null | undefined): boolean {
  return !!role && (MEMBERSHIP_REVIEWER_ROLES as readonly string[]).includes(role);
}

export function isMemberRole(value: unknown): value is MemberRole {
  return typeof value === "string" && (MEMBER_ROLES as readonly string[]).includes(value);
}

/** Rôles qu'un examinateur peut attribuer. */
export function assignableRoles(actorRole: string | null | undefined): MemberRole[] {
  if (actorRole === "administrateur") return [...MEMBER_ROLES];
  if (actorRole === "membre_bureau") return MEMBER_ROLES.filter((r) => !ELEVATED_ROLES.includes(r));
  return [];
}

export const memberListQuerySchema = z.object({
  status: z.enum([...MEMBER_STATUSES, "all"]).default("pending"),
  q: z.string().trim().max(100).optional().transform((v) => (v ? v : undefined)),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
});
export type MemberListQuery = z.infer<typeof memberListQuerySchema>;

export const reviewActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("approve"),
    role: z.enum(MEMBER_ROLES, { errorMap: () => ({ message: "Rôle invalide." }) }),
  }),
  z.object({
    action: z.literal("reject"),
    reason: z
      .string()
      .trim()
      .min(REJECTION_REASON_MIN, `Indiquez un motif (${REJECTION_REASON_MIN} caractères minimum).`)
      .max(REJECTION_REASON_MAX, `Le motif ne doit pas dépasser ${REJECTION_REASON_MAX} caractères.`),
  }),
  z.object({
    action: z.literal("change_role"),
    role: z.enum(MEMBER_ROLES, { errorMap: () => ({ message: "Rôle invalide." }) }),
  }),
  z.object({ action: z.literal("reopen") }),
]);
export type ReviewAction = z.infer<typeof reviewActionSchema>;

export interface ReviewActor {
  profileId: string;
  role: string | null;
}
export interface ReviewTarget {
  id: string;
  role: string | null;
  status: MemberStatus;
}

export type ReviewDecision =
  | { ok: true; data: { status: MemberStatus; role: MemberRole | null; rejectionReason: string | null } }
  | { ok: false; status: 403 | 409; error: string };

/**
 * Vérifie qu'une action d'examen est permise et calcule le nouvel état du profil.
 * Ne fait aucune écriture : la route API applique le résultat.
 */
export function decideReview(actor: ReviewActor, target: ReviewTarget, action: ReviewAction): ReviewDecision {
  if (!canReviewMemberships(actor.role)) {
    return { ok: false, status: 403, error: "Accès réservé au bureau et aux administrateurs." };
  }
  if (actor.profileId === target.id) {
    return { ok: false, status: 403, error: "Vous ne pouvez pas modifier votre propre adhésion." };
  }
  const actorIsAdmin = actor.role === "administrateur";
  if (!actorIsAdmin && target.role && ELEVATED_ROLES.includes(target.role as MemberRole)) {
    return { ok: false, status: 403, error: "Seul un administrateur peut modifier un membre du bureau ou un administrateur." };
  }
  const allowedRoles = assignableRoles(actor.role);
  const currentRole = isMemberRole(target.role) ? target.role : null;

  switch (action.action) {
    case "approve":
      if (target.status === "approved") {
        return { ok: false, status: 409, error: "Cette adhésion est déjà validée." };
      }
      if (!allowedRoles.includes(action.role)) {
        return { ok: false, status: 403, error: "Vous ne pouvez pas attribuer ce rôle." };
      }
      return { ok: true, data: { status: "approved", role: action.role, rejectionReason: null } };

    case "reject":
      if (target.status === "rejected") {
        return { ok: false, status: 409, error: "Cette adhésion est déjà refusée." };
      }
      return { ok: true, data: { status: "rejected", role: currentRole, rejectionReason: action.reason } };

    case "change_role":
      if (target.status !== "approved") {
        return { ok: false, status: 409, error: "Le rôle ne peut être modifié que pour un membre validé." };
      }
      if (!allowedRoles.includes(action.role)) {
        return { ok: false, status: 403, error: "Vous ne pouvez pas attribuer ce rôle." };
      }
      if (action.role === currentRole) {
        return { ok: false, status: 409, error: "Le membre a déjà ce rôle." };
      }
      return { ok: true, data: { status: "approved", role: action.role, rejectionReason: null } };

    case "reopen":
      if (target.status === "pending") {
        return { ok: false, status: 409, error: "Cette demande est déjà en attente." };
      }
      return { ok: true, data: { status: "pending", role: currentRole, rejectionReason: null } };
  }
}

/** Contenu de la notification et de l'e-mail envoyés au membre après une décision. */
export function reviewMessage(
  action: ReviewAction["action"],
  data: { role: MemberRole | null; rejectionReason: string | null },
): { title: string; message: string } | null {
  const roleLabel = data.role ? ROLE_LABELS[data.role] : "membre";
  switch (action) {
    case "approve":
      return {
        title: "Adhésion validée",
        message: `Bienvenue ! Votre adhésion à 2A – Acteurs de l'Avenir a été validée (rôle : ${roleLabel}).`,
      };
    case "reject":
      return {
        title: "Adhésion refusée",
        message: `Votre demande d'adhésion n'a pas été retenue. Motif : ${data.rejectionReason ?? "non précisé"}`,
      };
    case "change_role":
      return { title: "Rôle modifié", message: `Votre rôle dans l'association est désormais : ${roleLabel}.` };
    case "reopen":
      return null;
  }
}

export function displayName(p: { fullName?: string | null; firstName?: string | null; lastName?: string | null; email?: string | null }): string {
  const name = p.fullName?.trim() || [p.firstName, p.lastName].filter(Boolean).join(" ").trim();
  return name || p.email || "Sans nom";
}
