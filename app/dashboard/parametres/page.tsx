import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyToken } from "@/lib/jwt";
import prisma from "@/lib/prisma";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import SettingsPage from "@/components/settings/SettingsPage";

export const metadata = { title: "Paramètres – 2A Acteurs de l'Avenir" };

export default async function ParametresRoute() {
  const cookieStore = await cookies();
  const token = cookieStore.get("token")?.value;
  if (!token) redirect("/login?redirect=/dashboard/parametres");

  let payload: { userId: string; email: string };
  try {
    payload = verifyToken(token);
  } catch {
    redirect("/login?redirect=/dashboard/parametres");
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    include: { profile: true },
  });
  if (!user?.profile) redirect("/login");

  const profile = user.profile;

  const unreadCount = await prisma.notification.count({
    where: { userId: profile.id, isRead: false },
  });

  const breadcrumb = [
    { label: "Accueil", href: "/dashboard" },
    { label: "Paramètres" },
  ];

  const data = {
    id: profile.id,
    firstName: profile.firstName,
    lastName: profile.lastName,
    avatarUrl: profile.avatarUrl,
    email: profile.email ?? user.email,
    phone: profile.phone,
    jobTitle: profile.jobTitle,
    personalDescription: profile.personalDescription,
    country: profile.country,
    city: profile.city,
    role: profile.role,
    status: profile.status,
    twoFactorEnabled: profile.twoFactorEnabled,
    locale: profile.locale,
    themePreference: profile.themePreference,
  };

  return (
    <>
      <DashboardHeader unreadCount={unreadCount} profile={profile} breadcrumb={breadcrumb} />
      <main className="flex-1 overflow-y-auto p-6">
        <SettingsPage data={data} />
      </main>
    </>
  );
}
