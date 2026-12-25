import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuthApi } from "@/lib/auth-middleware";
import { computeEventStatus } from "@/lib/events";

// GET /api/events/[id] — détail complet d'un événement (membres connectés)
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: eventId } = await params;
  return requireAuthApi(request, async (_req, { userId }) => {
    const profile = await prisma.profile.findUnique({ where: { userId }, select: { id: true } });
    if (!profile) return NextResponse.json({ error: "Profil introuvable" }, { status: 404 });

    const event = await prisma.event.findUnique({
      where: { id: eventId },
      include: {
        scheduleItems: { orderBy: { order: "asc" } },
        documents: { orderBy: { createdAt: "desc" } },
        participants: {
          orderBy: { createdAt: "asc" },
          include: {
            profile: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
          },
        },
      },
    });

    if (!event) return NextResponse.json({ error: "Événement introuvable" }, { status: 404 });

    const now = new Date();
    const status = computeEventStatus(event, now);
    const registeredParticipants = event.participants.filter((p) => p.status === "inscrit");
    const myParticipation = event.participants.find((p) => p.profileId === profile.id) ?? null;

    return NextResponse.json({
      id: event.id,
      title: event.title,
      description: event.description,
      location: event.location,
      category: event.category,
      format: event.format,
      imageUrl: event.imageUrl,
      startDate: event.startDate,
      endDate: event.endDate,
      capacity: event.capacity,
      isFeatured: event.isFeatured,
      objectives: event.objectives,
      targetAudience: event.targetAudience,
      recommendedEquipment: event.recommendedEquipment,
      contactEmail: event.contactEmail,
      contactPhone: event.contactPhone,
      status,
      registeredCount: registeredParticipants.length,
      schedule: event.scheduleItems.map((s) => ({
        id: s.id,
        startTime: s.startTime,
        endTime: s.endTime,
        title: s.title,
      })),
      documents: event.documents.map((d) => ({
        id: d.id,
        name: d.name,
        fileType: d.fileType,
        url: d.url,
        sizeBytes: d.sizeBytes,
        createdAt: d.createdAt,
      })),
      participants: registeredParticipants.map((p) => ({
        id: p.id,
        role: p.role,
        profile: p.profile,
      })),
      myParticipation: myParticipation
        ? { status: myParticipation.status, role: myParticipation.role }
        : null,
    });
  });
}
