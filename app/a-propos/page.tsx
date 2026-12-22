import type { Metadata } from "next";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import PageHero from "@/components/layout/PageHero";
import AboutIntro from "@/components/about/AboutIntro";
import AboutHistory from "@/components/about/AboutHistory";
import AboutAxes, { AXES } from "@/components/about/AboutAxes";
import AboutCta from "@/components/about/AboutCta";
import prisma from "@/lib/prisma";
import { publicImage } from "@/lib/public-image";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "À propos – 2A Acteurs de l'Avenir",
  description:
    "Mission, vision, valeurs et axes d'action de 2A – Acteurs de l'Avenir, une association d'engagement, de formation et de projets concrets.",
};

export default async function AProposPage() {
  const [members, projects, events] = await Promise.all([
    prisma.profile.count({ where: { status: "approved" } }),
    prisma.project.count({ where: { isPublished: true } }),
    prisma.event.count({
      where: { isPublished: true, visibility: "public", startDate: { lte: new Date() } },
    }),
  ]);

  return (
    <div className="flex flex-col min-h-screen bg-white">
      <Header />
      <main className="flex-1 pt-20">
        <PageHero
          title="À propos de 2A"
          breadcrumb="À propos"
          description="Une association d'engagement, de formation et de projets concrets au service des personnes, des familles et des communautés."
          imageSrc={publicImage("/images/about-hero.jpg")}
        />
        <AboutIntro />
        <AboutHistory
          stats={{ members, projects, events, axes: AXES.length }}
          imageSrc={publicImage("/images/about-team.jpg")}
        />
        <AboutAxes />
        <AboutCta />
      </main>
      <Footer />
    </div>
  );
}
