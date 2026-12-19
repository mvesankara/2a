import { z } from "zod";

export const CONVERSATION_TYPES = ["direct", "project"] as const;
export type ConversationType = (typeof CONVERSATION_TYPES)[number];

export const createDirectConversationSchema = z.object({
  profileId: z.string().trim().min(1, "Le destinataire est requis"),
});

export const createMessageSchema = z.object({
  content: z.string().trim().min(1, "Le message ne peut pas être vide").max(4000),
});

/** Un profil peut accéder à une conversation uniquement s'il en est participant. */
export function isConversationParticipant(
  participants: { profileId: string }[],
  profileId: string
): boolean {
  return participants.some((p) => p.profileId === profileId);
}

export function conversationDisplayName(params: {
  conversation: { type: string; title: string | null; project: { name: string } | null };
  otherParticipants: { firstName: string | null; lastName: string | null }[];
}): string {
  const { conversation, otherParticipants } = params;
  if (conversation.type === "project") {
    return conversation.title ?? conversation.project?.name ?? "Conversation de projet";
  }
  const other = otherParticipants[0];
  if (!other) return "Conversation";
  return [other.firstName, other.lastName].filter(Boolean).join(" ") || "Membre";
}
