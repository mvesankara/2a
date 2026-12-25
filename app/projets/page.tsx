import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import prisma from "@/lib/prisma";
import ProjectCard, { categoryConfig } from "@/components/projects/ProjectCard";

export const revalidate = 60;
export const metadata = { title: "Nos projets – 2A Acteurs de l'Avenir" };

export default async function ProjetsPublicPage({
  searchParams,
}: {
  searchParams: Promise<{ categorie?: string }>;
}) {
  const { categorie } = await searchParams;

  const projects = await prisma.project.findMany({
    where: {
      isPublished: true,
      ...(categorie ? { category: categorie } : {}),
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      shortDescription: true,
      category: true,
      imageUrl: true,
    },
  });

  const categories = Object.keys(categoryConfig);

  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-1 pt-32 pb-20 bg-[#F8F7F2]">
        <div className="container mx-auto px-4 xl:px-6">
          <div className="max-w-2xl mb-10">
            <p className="text-accent font-semibold text-sm uppercase tracking-widest mb-3">Nos Projets</p>
            <h1 className="text-3xl md:text-4xl font-black text-primary mb-4">
              Des actions concrètes sur le terrain
            </h1>
            <p className="text-gray-600 leading-relaxed">
              Découvrez l&apos;ensemble des projets portés par Acteurs de l&apos;Avenir en France et au Gabon,
              au service de l&apos;éducation, de l&apos;environnement et de l&apos;inclusion sociale.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 mb-10">
            <Link
              href="/projets"
              className={`text-sm font-semibold px-4 py-2 rounded-full transition-colors ${
                !categorie ? "bg-primary text-white" : "bg-white text-gray-600 border border-gray-200 hover:border-primary"
              }`}
            >
              Tous
            </Link>
            {categories.map((cat) => (
              <Link
                key={cat}
                href={`/projets?categorie=${encodeURIComponent(cat)}`}
                className={`text-sm font-semibold px-4 py-2 rounded-full transition-colors ${
                  categorie === cat ? "bg-primary text-white" : "bg-white text-gray-600 border border-gray-200 hover:border-primary"
                }`}
              >
                {cat}
              </Link>
            ))}
          </div>

          {projects.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {projects.map((project) => (
                <ProjectCard key={project.id} project={project} />
              ))}
            </div>
          ) : (
            <div className="text-center py-16 text-gray-400">
              <p>Aucun projet publié {categorie ? `dans la catégorie « ${categorie} »` : ""} pour le moment.</p>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
