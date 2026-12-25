import type { Metadata } from "next";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import PageHero from "@/components/layout/PageHero";
import PrivacyContent from "@/components/privacy/PrivacyContent";
import PrivacyToc from "@/components/privacy/PrivacyToc";
import { publicImage } from "@/lib/public-image";

export const metadata: Metadata = {
  title: "Politique de confidentialité – 2A Acteurs de l'Avenir",
  description: "Comment l'association 2A – Acteurs de l'Avenir collecte, utilise, protège et conserve vos données personnelles, et comment exercer vos droits.",
};

// Contenu statique : la page est générée au build.
export const dynamic = "force-static";

export default function PrivacyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />
      <main className="flex-1 pt-20">
        <PageHero
          title="Politique de confidentialité"
          breadcrumb="Confidentialité"
          description="Comment nous collectons, utilisons, protégeons et conservons vos données personnelles."
          imageSrc={publicImage("/images/faq-hero.jpg") ?? publicImage("/images/about-hero.jpg")}
        />
        <div className="container mx-auto grid grid-cols-1 gap-6 px-4 py-6 lg:grid-cols-[minmax(0,280px)_minmax(0,1fr)] xl:px-6">
          <PrivacyToc />
          <PrivacyContent />
        </div>
      </main>
      <Footer />
    </div>
  );
}
