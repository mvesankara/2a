import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { verifyToken } from "@/lib/jwt";
import prisma from "@/lib/prisma";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import EventDetailPage from "@/components/events/EventDetailPage";
import { computeEventStatus } from "@/lib/events";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const event = await prisma.event.findUnique({ where: { id }, select: { title: true } });
  return { title: event ? `${event.title} – 2A` : "Événement – 2A" };
}

export default async function EventDetailRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const cookieStore = await cookies();
  const token = cookieStore.get("token")?.value;
  if (!token) redirect(`/login?redirect=/dashboard/evenements/${id}`);

  let payload: { userId: string; email: string };
  try {
    payload = verifyToken(token);
  } catch {
    redirect(`/login?redirect=/dashboard/evenements/${id}`);
  }

  const [user, event] = await Promise.all([
    prisma.user.findUnique({
      where: { id: payload.userId },
      include: { profile: { select: { id: true, firstName: true, lastName: true, avatarUrl: true, role: true } } },
    }),
    prisma.event.findUnique({
      where: { id },
      include: {
        scheduleItems: { orderBy: { order: "asc" } },
        documents: { orderBy: { createdAt: "desc" } },
        participants: {
          where: { status: "inscrit" },
          orderBy: { createdAt: "asc" },
          include: {
            profile: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
          },
        },
      },
    }),
  ]);

  if (!user?.profile) redirect("/login");
  if (!event) notFound();

  const unreadCount = await prisma.notification.count({
    where: { userId: user.profile.id, isRead: false },
  });

  const now = new Date();
  const status = computeEventStatus(event, now);
  const myParticipation = event.participants.find((p) => p.profileId === user.profile!.id) ?? null;

  const breadcrumb = [
    { label: "Accueil", href: "/dashboard" },
    { label: "Événements", href: "/dashboard/evenements" },
    { label: event.title },
  ];

  const data = {
    id: event.id,
    title: event.title,
    description: event.description,
    location: event.location,
    category: event.category,
    format: event.format,
    imageUrl: event.imageUrl,
    startDate: event.startDate.toISOString(),
    endDate: event.endDate ? event.endDate.toISOString() : null,
    capacity: event.capacity,
    isFeatured: event.isFeatured,
    objectives: event.objectives,
    targetAudience: event.targetAudience,
    recommendedEquipment: event.recommendedEquipment,
    contactEmail: event.contactEmail,
    contactPhone: event.contactPhone,
    status,
    registeredCount: event.participants.length,
    schedule: event.scheduleItems.map((s) => ({
      id: s.id, startTime: s.startTime, endTime: s.endTime, title: s.title,
    })),
    documents: event.documents.map((d) => ({
      id: d.id, name: d.name, fileType: d.fileType, url: d.url, sizeBytes: d.sizeBytes,
      createdAt: d.createdAt.toISOString(),
    })),
    participants: event.participants.map((p) => ({
      id: p.id,
      role: p.role,
      profile: {
        id: p.profile.id, firstName: p.profile.firstName,
        lastName: p.profile.lastName, avatarUrl: p.profile.avatarUrl,
      },
    })),
    myParticipation: myParticipation ? { status: myParticipation.status, role: myParticipation.role } : null,
  };

  return (
    <>
      <DashboardHeader unreadCount={unreadCount} profile={user.profile} breadcrumb={breadcrumb} />
      <main className="flex-1 overflow-y-auto p-6">
        <EventDetailPage event={data} />
      </main>
    </>
  );
}
