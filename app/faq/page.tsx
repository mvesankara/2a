import type { Metadata } from "next";
import Link from "next/link";
import { SearchX } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import PageHero from "@/components/layout/PageHero";
import FaqCategories from "@/components/faq/FaqCategories";
import FaqHelpCard from "@/components/faq/FaqHelpCard";
import FaqList from "@/components/faq/FaqList";
import FaqSearchForm from "@/components/faq/FaqSearchForm";
import { FAQ_ITEMS } from "@/content/faq";
import { FAQ_QUERY_MAX, categoryLabel, countByCategory, faqJsonLd, isFaqCategory, searchFaq } from "@/lib/faq";
import { publicImage } from "@/lib/public-image";

export const metadata: Metadata = {
  title: "Foire aux questions – 2A Acteurs de l'Avenir",
  description: "Adhésion, cotisation, dons, projets, événements, espace membre : les réponses aux questions les plus fréquentes sur l'association 2A.",
};

type Search = { q?: string | string[]; categorie?: string | string[] };
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function FaqPage({ searchParams }: { searchParams: Promise<Search> }) {
  const params = await searchParams;
  const query = first(params.q).trim().slice(0, FAQ_QUERY_MAX);
  const rawCategory = first(params.categorie);
  const category = isFaqCategory(rawCategory) ? rawCategory : null;

  const results = searchFaq(FAQ_ITEMS, query, category ?? undefined);
  const heading = query
    ? `${results.length === 0 ? "Aucun" : results.length} résultat${results.length > 1 ? "s" : ""} pour « ${query} »`
    : category
      ? categoryLabel(category)
      : "Questions fréquentes";

  return (
    <div className="flex min-h-screen flex-col bg-white">
      {/* Données structurées : toutes les questions, indépendamment du filtre affiché. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: faqJsonLd(FAQ_ITEMS) }} />
      <Header />
      <main className="flex-1 pt-20">
        <PageHero
          title="Foire aux questions (FAQ)"
          breadcrumb="FAQ"
          description="Retrouvez ici les réponses aux questions les plus fréquentes sur notre association, ses activités et son fonctionnement."
          imageSrc={publicImage("/images/faq-hero.jpg") ?? publicImage("/images/about-hero.jpg")}
        />

        <div className="container mx-auto px-4 py-6 xl:px-6">
          <FaqSearchForm key={query} defaultQuery={query} />

          <div className="mt-6 grid grid-cols-1 gap-6 border-t border-gray-100 pt-6 lg:grid-cols-[minmax(0,370px)_minmax(0,1fr)]">
            <div className="space-y-5 lg:order-none">
              <FaqCategories active={query ? null : category} counts={countByCategory(FAQ_ITEMS)} total={FAQ_ITEMS.length} />
              <div className="hidden lg:block"><FaqHelpCard /></div>
            </div>

            <section aria-labelledby="faq-results-title" aria-live="polite">
              <h2 id="faq-results-title" className="mb-4 flex items-center gap-3 text-2xl font-bold text-gray-900 sm:text-3xl">
                <span aria-hidden="true" className="h-8 w-1.5 flex-shrink-0 rounded-full bg-accent" />
                <span className="min-w-0 break-words">{heading}</span>
              </h2>

              {results.length > 0 ? (
                <FaqList key={`${query}|${category}`} items={results} openFirst />
              ) : (
                <div className="rounded-xl border-2 border-dashed border-gray-200 p-8 text-center">
                  <SearchX size={36} className="mx-auto mb-3 text-gray-400" aria-hidden="true" />
                  <p className="font-semibold text-gray-900">Aucune question ne correspond à votre recherche.</p>
                  <p className="mt-1 text-gray-600">Essayez d&apos;autres mots-clés ou posez-nous directement votre question.</p>
                  <div className="mt-4 flex flex-wrap justify-center gap-3">
                    <Link href="/faq" className="rounded-lg border-2 border-primary px-4 py-2 font-semibold text-primary hover:bg-[#E8F3F1]">
                      Voir toutes les questions
                    </Link>
                    <Link href="/contact?objet=question" className="rounded-lg bg-primary px-4 py-2 font-semibold text-white hover:bg-primary-light">
                      Nous contacter
                    </Link>
                  </div>
                </div>
              )}

              {query && results.length > 0 && (
                <p className="mt-4 text-sm text-gray-600">
                  <Link href="/faq" className="font-semibold text-primary underline">Effacer la recherche</Link>
                </p>
              )}
            </section>

            <div className="lg:hidden"><FaqHelpCard /></div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
