import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { verifyToken } from "@/lib/jwt";
import prisma from "@/lib/prisma";
import { canReviewMemberships } from "@/lib/membership-review";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import MembershipReviewPage from "@/components/admin/MembershipReviewPage";

export const metadata = { title: "Adhésions – Administration – 2A Acteurs de l'Avenir" };

const LOGIN = "/login?redirect=/dashboard/admin/adhesions";

export default async function AdminMembershipsRoute() {
  const token = (await cookies()).get("token")?.value;
  if (!token) redirect(LOGIN);

  let payload: { userId: string };
  try {
    payload = verifyToken(token);
  } catch {
    redirect(LOGIN);
  }

  const profile = await prisma.profile.findUnique({
    where: { userId: payload.userId },
    select: { id: true, firstName: true, lastName: true, avatarUrl: true, role: true, status: true },
  });
  if (!profile) redirect("/login");

  const unreadCount = await prisma.notification.count({ where: { userId: profile.id, isRead: false } });
  const allowed = profile.status === "approved" && canReviewMemberships(profile.role);

  return (
    <>
      <DashboardHeader
        unreadCount={unreadCount}
        profile={profile}
        breadcrumb={[{ label: "Accueil", href: "/dashboard" }, { label: "Administration" }, { label: "Adhésions" }]}
      />
      <main className="flex-1 overflow-y-auto p-4 sm:p-6">
        {allowed ? (
          <MembershipReviewPage actorRole={profile.role!} actorProfileId={profile.id} />
        ) : (
          <div className="mx-auto mt-10 max-w-md rounded-2xl border border-gray-100 bg-white p-8 text-center">
            <ShieldAlert className="mx-auto mb-3 text-amber-500" size={36} />
            <h1 className="text-lg font-black text-gray-800">Accès réservé</h1>
            <p className="mt-2 text-sm text-gray-500">
              Cette page est réservée aux membres du bureau et aux administrateurs.
            </p>
            <Link href="/dashboard" className="mt-5 inline-block rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white">
              Retour au tableau de bord
            </Link>
          </div>
        )}
      </main>
    </>
  );
}
