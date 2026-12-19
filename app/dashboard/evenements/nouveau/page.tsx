import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { verifyToken } from "@/lib/jwt";
import prisma from "@/lib/prisma";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import NewEventWizard from "@/components/events/NewEventWizard";
import { canManageEvents } from "@/lib/events";

export const metadata = { title: "Nouvel événement – 2A Acteurs de l'Avenir" };

export default async function NouvelEvenementPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get("token")?.value;
  if (!token) redirect("/login?redirect=/dashboard/evenements/nouveau");

  let payload: { userId: string; email: string };
  try {
    payload = verifyToken(token);
  } catch {
    redirect("/login?redirect=/dashboard/evenements/nouveau");
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    include: { profile: { select: { id: true, firstName: true, lastName: true, avatarUrl: true, role: true } } },
  });
  if (!user?.profile) redirect("/login");

  const unreadCount = await prisma.notification.count({
    where: { userId: user.profile.id, isRead: false },
  });

  const breadcrumb = [
    { label: "Accueil", href: "/dashboard" },
    { label: "Événements", href: "/dashboard/evenements" },
    { label: "Nouvel événement" },
  ];

  if (!canManageEvents(user.profile.role)) {
    return (
      <>
        <DashboardHeader unreadCount={unreadCount} profile={user.profile} breadcrumb={breadcrumb} />
        <main className="flex-1 overflow-y-auto p-6 flex items-center justify-center">
          <div className="max-w-md w-full bg-white rounded-2xl border border-gray-100 shadow-sm p-8 text-center">
            <div className="w-14 h-14 rounded-2xl bg-red-50 flex items-center justify-center mx-auto mb-4">
              <ShieldAlert size={26} className="text-red-500" />
            </div>
            <h1 className="text-lg font-bold text-gray-800 mb-2">Accès non autorisé</h1>
            <p className="text-sm text-gray-500 mb-6">
              Seuls les administrateurs et les membres du bureau peuvent créer un événement.
            </p>
            <Link
              href="/dashboard/evenements"
              className="inline-flex items-center justify-center px-5 py-2.5 bg-primary text-white text-sm font-semibold rounded-xl hover:bg-primary/90 transition-colors"
            >
              Retour aux événements
            </Link>
          </div>
        </main>
      </>
    );
  }

  return (
    <>
      <DashboardHeader unreadCount={unreadCount} profile={user.profile} breadcrumb={breadcrumb} />
      <main className="flex-1 overflow-y-auto p-6">
        <NewEventWizard />
      </main>
    </>
  );
}
