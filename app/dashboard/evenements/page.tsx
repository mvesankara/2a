import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyToken } from "@/lib/jwt";
import prisma from "@/lib/prisma";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import EventsPage from "@/components/events/EventsPage";

export const metadata = { title: "Événements – 2A Acteurs de l'Avenir" };

const EVENT_MANAGER_ROLES = ["administrateur", "membre_bureau"];

export default async function EvenementsRoute() {
  const cookieStore = await cookies();
  const token = cookieStore.get("token")?.value;
  if (!token) redirect("/login?redirect=/dashboard/evenements");

  let payload: { userId: string; email: string };
  try {
    payload = verifyToken(token);
  } catch {
    redirect("/login?redirect=/dashboard/evenements");
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    include: {
      profile: { select: { id: true, firstName: true, lastName: true, avatarUrl: true, role: true } },
    },
  });
  if (!user?.profile) redirect("/login");

  const unreadCount = await prisma.notification.count({
    where: { userId: user.profile.id, isRead: false },
  });

  const canCreateEvent = Boolean(user.profile.role && EVENT_MANAGER_ROLES.includes(user.profile.role));

  const breadcrumb = [
    { label: "Accueil", href: "/dashboard" },
    { label: "Événements" },
  ];

  return (
    <>
      <DashboardHeader unreadCount={unreadCount} profile={user.profile} breadcrumb={breadcrumb} />
      <main className="flex-1 overflow-y-auto p-6">
        <EventsPage canCreateEvent={canCreateEvent} />
      </main>
    </>
  );
}
