import { z } from "zod";

export const NOTIFICATION_TYPES = [
  "event",
  "article",
  "task",
  "invitation",
  "document",
  "message",
  "project",
  "payment",
  "announcement",
  "membership",
] as const;

export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export const NOTIFICATION_TYPE_LABELS: Record<NotificationType, string> = {
  event: "Événement",
  article: "Article",
  task: "Tâche",
  invitation: "Invitation",
  document: "Document",
  message: "Message",
  project: "Projet",
  payment: "Paiement",
  announcement: "Annonce",
  membership: "Adhésion",
};

export type NotificationTab = "toutes" | "non_lues" | "lues" | "importantes";

export const notificationFilterSchema = z.object({
  tab: z.enum(["toutes", "non_lues", "lues", "importantes"]).optional().default("toutes"),
  type: z.enum(NOTIFICATION_TYPES).optional(),
  period: z.enum(["today", "week", "month", "all"]).optional().default("all"),
  page: z.coerce.number().int().positive().optional().default(1),
  pageSize: z.coerce.number().int().positive().max(50).optional().default(8),
});

export function periodStartDate(period: "today" | "week" | "month" | "all", now: Date): Date | null {
  if (period === "all") return null;
  const start = new Date(now);
  if (period === "today") {
    start.setHours(0, 0, 0, 0);
    return start;
  }
  if (period === "week") {
    start.setDate(start.getDate() - 7);
    return start;
  }
  start.setMonth(start.getMonth() - 1);
  return start;
}
