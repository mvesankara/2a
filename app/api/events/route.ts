import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuthApi } from "@/lib/auth-middleware";
import { canManageEvents, computeEventStatus, createEventSchema } from "@/lib/events";

// GET /api/events — liste filtrable des événements (lecture publique aux membres connectés)
export async function GET(request: NextRequest) {
  return requireAuthApi(request, async (req, { userId }) => {
    const profile = await prisma.profile.findUnique({ where: { userId }, select: { id: true } });
    if (!profile) return NextResponse.json({ error: "Profil introuvable" }, { status: 404 });

    const { searchParams } = req.nextUrl;
    const search = searchParams.get("search") ?? "";
    const category = searchParams.get("category") ?? "";
    const location = searchParams.get("location") ?? "";
    const format = searchParams.get("format") ?? "";
    const tab = searchParams.get("tab") ?? "all"; // all | a_venir | en_cours | passe
    const month = searchParams.get("month"); // YYYY-MM, pour le calendrier

    const now = new Date();

    const where: Parameters<typeof prisma.event.findMany>[0]["where"] = {
      ...(search && {
        OR: [
          { title: { contains: search, mode: "insensitive" } },
          { description: { contains: search, mode: "insensitive" } },
        ],
      }),
      ...(category && { category: { equals: category, mode: "insensitive" } }),
      ...(location && { location: { contains: location, mode: "insensitive" } }),
      ...(format && { format }),
    };

    const [events, categories, locations, myRegistrations] = await Promise.all([
      prisma.event.findMany({
        where,
        orderBy: { startDate: "asc" },
        include: { participants: { select: { id: true, profileId: true, status: true } } },
      }),
      prisma.event.findMany({ select: { category: true }, distinct: ["category"] }),
      prisma.event.findMany({ select: { location: true }, distinct: ["location"] }),
      prisma.eventParticipant.findMany({
        where: { profileId: profile.id },
        select: { eventId: true, status: true },
      }),
    ]);

    const myRegistrationMap = new Map(myRegistrations.map((r) => [r.eventId, r.status]));

    const enriched = events.map((e) => {
      const status = computeEventStatus(e, now);
      return {
        id: e.id,
        title: e.title,
        description: e.description,
        location: e.location,
        category: e.category,
        format: e.format,
        imageUrl: e.imageUrl,
        startDate: e.startDate,
        endDate: e.endDate,
        capacity: e.capacity,
        isFeatured: e.isFeatured,
        registeredCount: e.participants.filter((p) => p.status === "inscrit").length,
        myStatus: myRegistrationMap.get(e.id) ?? null,
        status,
      };
    });

    const filtered = tab === "all" ? enriched : enriched.filter((e) => e.status === tab);

    const forCalendar = month
      ? enriched.filter((e) => {
          const key = `${e.startDate.getFullYear()}-${String(e.startDate.getMonth() + 1).padStart(2, "0")}`;
          return key === month;
        })
      : enriched;

    return NextResponse.json({
      events: filtered,
      stats: {
        total: enriched.length,
        a_venir: enriched.filter((e) => e.status === "a_venir").length,
        en_cours: enriched.filter((e) => e.status === "en_cours").length,
        passe: enriched.filter((e) => e.status === "passe").length,
      },
      categories: categories.map((c) => c.category).filter(Boolean).sort(),
      locations: locations.map((l) => l.location).filter(Boolean).sort(),
      calendarEvents: forCalendar.map((e) => ({ id: e.id, title: e.title, startDate: e.startDate, status: e.status })),
      myRegistrationsCount: myRegistrations.filter((r) => r.status === "inscrit").length,
    });
  });
}

// POST /api/events — création d'un événement (administrateur, membre_bureau)
export async function POST(request: NextRequest) {
  return requireAuthApi(request, async (req, { userId }) => {
    const profile = await prisma.profile.findUnique({ where: { userId }, select: { id: true, role: true } });
    if (!profile) return NextResponse.json({ error: "Profil introuvable" }, { status: 404 });

    if (!canManageEvents(profile.role)) {
      return NextResponse.json({ error: "Accès non autorisé" }, { status: 403 });
    }

    const body = await req.json().catch(() => null);
    const parsed = createEventSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 400 });
    }

    const data = parsed.data;
    if (data.endDate && new Date(data.endDate) < new Date(data.startDate)) {
      return NextResponse.json(
        { error: { endDate: ["La date de fin doit être postérieure à la date de début"] } },
        { status: 400 }
      );
    }

    const event = await prisma.event.create({
      data: {
        title: data.title,
        description: data.description || null,
        location: data.location || null,
        category: data.category || null,
        format: data.format,
        startDate: new Date(data.startDate),
        endDate: data.endDate ? new Date(data.endDate) : null,
        capacity: data.allowRegistrations ? data.capacity ?? null : null,
        imageUrl: data.imageUrl || null,
        isFeatured: data.isFeatured,
        visibility: data.visibility,
        allowRegistrations: data.allowRegistrations,
        isPublished: data.isPublished,
        createdBy: profile.id,
        scheduleItems: data.schedule.length
          ? {
              create: data.schedule.map((s, i) => ({
                startTime: s.startTime,
                endTime: s.endTime || null,
                title: s.title,
                order: i,
              })),
            }
          : undefined,
      },
    });

    if (data.notifyMembers) {
      const approvedProfiles = await prisma.profile.findMany({
        where: { status: "approved", id: { not: profile.id } },
        select: { id: true },
      });
      if (approvedProfiles.length > 0) {
        await prisma.notification.createMany({
          data: approvedProfiles.map((p) => ({
            userId: p.id,
            title: "Nouvel événement",
            message: `${event.title} — ${new Date(event.startDate).toLocaleDateString("fr-FR")}`,
            type: "event",
            relatedEntityId: event.id,
            relatedEntityType: "event",
          })),
        });
      }
    }

    return NextResponse.json(event, { status: 201 });
  });
}
