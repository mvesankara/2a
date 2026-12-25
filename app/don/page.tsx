import type { Metadata } from "next";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import PageHero from "@/components/layout/PageHero";
import DonationReasons from "@/components/donation/DonationReasons";
import DonationForm from "@/components/donation/DonationForm";
import DonationTrust from "@/components/donation/DonationTrust";
import { getArticleViewerFromCookies } from "@/lib/article-viewer";
import { DONATION_FREQUENCIES, amountError, parseAmountToCents, type DonationFrequency } from "@/lib/donations";
import prisma from "@/lib/prisma";
import { publicImage } from "@/lib/public-image";

export const metadata: Metadata = {
  title: "Faire un don – 2A Acteurs de l'Avenir",
  description: "Soutenez les actions de 2A – Acteurs de l'Avenir : formation, entraide, insertion et projets durables en France et au Gabon.",
};

type Search = { montant?: string | string[]; frequence?: string | string[] };
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function DonationPage({ searchParams }: { searchParams: Promise<Search> }) {
  const params = await searchParams;

  // Liens pré-remplis possibles depuis d'autres pages : /don?montant=25&frequence=mensuel
  const cents = parseAmountToCents(first(params.montant) ?? "");
  const initialAmountEur = cents !== null && amountError(cents) === null && cents % 100 === 0 ? cents / 100 : null;
  const freq = first(params.frequence);
  const initialFrequency: DonationFrequency = (DONATION_FREQUENCIES as readonly string[]).includes(freq ?? "")
    ? (freq as DonationFrequency)
    : "ponctuel";

  const viewer = await getArticleViewerFromCookies();
  const profile = viewer
    ? await prisma.profile.findUnique({ where: { id: viewer.profileId }, select: { firstName: true, lastName: true, email: true } })
    : null;

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />
      <main className="flex-1 pt-20">
        <PageHero
          title="Faire un don"
          breadcrumb="Faire un don"
          description="Soutenez nos actions et contribuez à un impact concret et durable auprès des personnes, des familles et des communautés."
          imageSrc={publicImage("/images/don-hero.jpg") ?? publicImage("/images/about-hero.jpg")}
        />
        <div className="container mx-auto grid grid-cols-1 gap-8 px-4 py-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:gap-6 xl:px-6">
          <DonationReasons />
          <DonationForm
            defaultName={[profile?.firstName, profile?.lastName].filter(Boolean).join(" ")}
            defaultEmail={profile?.email ?? ""}
            isLoggedIn={!!profile}
            initialAmountEur={initialAmountEur}
            initialFrequency={initialFrequency}
          />
        </div>
        <DonationTrust />
      </main>
      <Footer />
    </div>
  );
}
