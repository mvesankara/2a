import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, MapPin, Calendar, Target, Users2 } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import prisma from "@/lib/prisma";
import { categoryConfig } from "@/components/projects/ProjectCard";

export const revalidate = 60;

const STATUS_LABELS: Record<string, string> = {
  en_cours: "En cours",
  en_revue: "En revue",
  cloture: "Clôturé",
};

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const project = await prisma.project.findFirst({ where: { id, isPublished: true }, select: { name: true } });
  return { title: project ? `${project.name} – 2A Acteurs de l'Avenir` : "Projet introuvable" };
}

export default async function ProjetDetailPublicPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const project = await prisma.project.findFirst({
    where: { id, isPublished: true },
    select: {
      id: true, name: true, shortDescription: true, description: true, category: true, imageUrl: true,
      status: true, progress: true, city: true, country: true, startDate: true, endDate: true,
      problemStatement: true, objectives: true, plannedActivities: true, targetBeneficiaries: true,
    },
  });

  if (!project) notFound();

  const config = categoryConfig[project.category ?? ""] ?? { icon: Target, color: "text-primary", bg: "bg-primary/10" };
  const Icon = config.icon;
  const location = [project.city, project.country].filter(Boolean).join(", ");

  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-1 pt-32 pb-20 bg-[#F8F7F2]">
        <div className="container mx-auto px-4 xl:px-6 max-w-4xl">
          <Link href="/projets" className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:text-accent mb-6 transition-colors">
            <ArrowLeft size={16} /> Retour aux projets
          </Link>

          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="relative h-72 bg-gradient-to-br from-primary/10 to-primary/30 flex items-center justify-center overflow-hidden">
              {project.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={project.imageUrl} alt={project.name} className="w-full h-full object-cover" />
              ) : (
                <div className="flex flex-col items-center gap-2 text-primary/40">
                  <Icon size={56} />
                  <span className="text-sm">Photo à venir</span>
                </div>
              )}
              {project.category && (
                <span className={`absolute top-4 left-4 ${config.bg} ${config.color} text-xs font-semibold px-3 py-1.5 rounded-full`}>
                  {project.category}
                </span>
              )}
            </div>

            <div className="p-8">
              <h1 className="text-2xl md:text-3xl font-black text-primary mb-4">{project.name}</h1>

              <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500 mb-6">
                {location && (
                  <span className="flex items-center gap-1.5"><MapPin size={14} /> {location}</span>
                )}
                {project.startDate && (
                  <span className="flex items-center gap-1.5">
                    <Calendar size={14} />
                    {new Date(project.startDate).toLocaleDateString("fr-FR", { year: "numeric", month: "long" })}
                  </span>
                )}
                <span className="px-2.5 py-1 rounded-full bg-gray-100 text-gray-600 font-semibold text-xs">
                  {STATUS_LABELS[project.status] ?? project.status}
                </span>
              </div>

              {project.status !== "cloture" && (
                <div className="mb-6">
                  <div className="flex items-center justify-between text-xs text-gray-500 mb-1.5">
                    <span>Avancement</span>
                    <span className="font-semibold">{project.progress}%</span>
                  </div>
                  <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full bg-accent rounded-full" style={{ width: `${project.progress}%` }} />
                  </div>
                </div>
              )}

              <p className="text-gray-600 leading-relaxed mb-8">
                {project.description ?? project.shortDescription}
              </p>

              {(project.objectives || project.targetBeneficiaries) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 border-t border-gray-100 pt-6">
                  {project.objectives && (
                    <div>
                      <h3 className="flex items-center gap-2 text-sm font-bold text-gray-800 mb-2">
                        <Target size={15} className="text-primary" /> Objectifs
                      </h3>
                      <p className="text-sm text-gray-500 leading-relaxed">{project.objectives}</p>
                    </div>
                  )}
                  {project.targetBeneficiaries && (
                    <div>
                      <h3 className="flex items-center gap-2 text-sm font-bold text-gray-800 mb-2">
                        <Users2 size={15} className="text-primary" /> Bénéficiaires
                      </h3>
                      <p className="text-sm text-gray-500 leading-relaxed">{project.targetBeneficiaries}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
