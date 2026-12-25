import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuthApi } from "@/lib/auth-middleware";
import { canRegisterForEvent } from "@/lib/events";

// POST /api/events/[id]/register — l'utilisateur courant s'inscrit à l'événement
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: eventId } = await params;
  return requireAuthApi(request, async (_req, { userId }) => {
    const profile = await prisma.profile.findUnique({ where: { userId }, select: { id: true } });
    if (!profile) return NextResponse.json({ error: "Profil introuvable" }, { status: 404 });

    const event = await prisma.event.findUnique({
      where: { id: eventId },
      include: { participants: { select: { status: true } } },
    });
    if (!event) return NextResponse.json({ error: "Événement introuvable" }, { status: 404 });

    const existing = await prisma.eventParticipant.findUnique({
      where: { eventId_profileId: { eventId, profileId: profile.id } },
    });

    const check = canRegisterForEvent({
      event,
      registeredCount: event.participants.filter((p) => p.status === "inscrit").length,
      currentStatus: existing?.status,
      now: new Date(),
    });

    if (!check.allowed) {
      const messages: Record<string, string> = {
        event_ended: "Cet événement est déjà terminé",
        already_registered: "Vous êtes déjà inscrit à cet événement",
        full: "Cet événement est complet",
      };
      return NextResponse.json({ error: messages[check.reason!] }, { status: 409 });
    }

    const participant = await prisma.eventParticipant.upsert({
      where: { eventId_profileId: { eventId, profileId: profile.id } },
      update: { status: "inscrit" },
      create: { eventId, profileId: profile.id, status: "inscrit" },
    });

    return NextResponse.json(participant, { status: 201 });
  });
}

// DELETE /api/events/[id]/register — l'utilisateur courant se désinscrit
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: eventId } = await params;
  return requireAuthApi(request, async (_req, { userId }) => {
    const profile = await prisma.profile.findUnique({ where: { userId }, select: { id: true } });
    if (!profile) return NextResponse.json({ error: "Profil introuvable" }, { status: 404 });

    const existing = await prisma.eventParticipant.findUnique({
      where: { eventId_profileId: { eventId, profileId: profile.id } },
    });
    if (!existing) {
      return NextResponse.json({ error: "Vous n'êtes pas inscrit à cet événement" }, { status: 404 });
    }

    await prisma.eventParticipant.delete({
      where: { eventId_profileId: { eventId, profileId: profile.id } },
    });

    return NextResponse.json({ success: true });
  });
}
