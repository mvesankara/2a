import { existsSync } from "fs";
import path from "path";
import type { Metadata } from "next";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import AboutHero from "@/components/about/AboutHero";
import AboutIntro from "@/components/about/AboutIntro";
import AboutHistory from "@/components/about/AboutHistory";
import AboutAxes, { AXES } from "@/components/about/AboutAxes";
import AboutCta from "@/components/about/AboutCta";
import prisma from "@/lib/prisma";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "À propos – 2A Acteurs de l'Avenir",
  description:
    "Mission, vision, valeurs et axes d'action de 2A – Acteurs de l'Avenir, une association d'engagement, de formation et de projets concrets.",
};

function publicImage(src: string): string | null {
  return existsSync(path.join(process.cwd(), "public", src)) ? src : null;
}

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
        <AboutHero imageSrc={publicImage("/images/about-hero.jpg")} />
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
