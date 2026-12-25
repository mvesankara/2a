import type { Metadata } from "next";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import PageHero from "@/components/layout/PageHero";
import ContactAside from "@/components/contact/ContactAside";
import ContactForm from "@/components/contact/ContactForm";
import ContactLinks from "@/components/contact/ContactLinks";
import { getArticleViewerFromCookies } from "@/lib/article-viewer";
import { isContactSubject } from "@/lib/contact";
import prisma from "@/lib/prisma";
import { publicImage } from "@/lib/public-image";

export const metadata: Metadata = {
  title: "Contact – 2A Acteurs de l'Avenir",
  description: "Une question, une idée de projet, une demande de partenariat ? Écrivez à l'association 2A – Acteurs de l'Avenir.",
};

export default async function ContactPage({ searchParams }: { searchParams: Promise<{ objet?: string | string[] }> }) {
  const { objet } = await searchParams;
  const subject = Array.isArray(objet) ? objet[0] : objet;

  const viewer = await getArticleViewerFromCookies();
  const profile = viewer
    ? await prisma.profile.findUnique({ where: { id: viewer.profileId }, select: { firstName: true, lastName: true, email: true } })
    : null;

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />
      <main className="flex-1 pt-20">
        <PageHero
          title="Nous contacter"
          breadcrumb="Contact"
          description="Une question, une idée de projet, une demande de partenariat ? Écrivez-nous, nous vous répondrons dans les meilleurs délais."
          imageSrc={publicImage("/images/about-hero.jpg")}
        />
        <div className="container mx-auto grid grid-cols-1 gap-6 px-4 py-5 lg:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)] xl:px-6">
          <ContactForm
            defaultSubject={isContactSubject(subject) ? subject : ""}
            defaultName={[profile?.firstName, profile?.lastName].filter(Boolean).join(" ")}
            defaultEmail={profile?.email ?? ""}
          />
          <ContactAside />
        </div>
        <ContactLinks />
      </main>
      <Footer />
    </div>
  );
}
