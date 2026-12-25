import Link from "next/link";
import { ArrowRight } from "lucide-react";
import ProjectCard, { type PublicProject } from "@/components/projects/ProjectCard";

export default function ProjectsSection({ projects }: { projects: PublicProject[] }) {
  return (
    <section className="py-24 bg-[#F8F7F2]">
      <div className="container mx-auto px-4 xl:px-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-4">
          <div>
            <p className="text-accent font-semibold text-sm uppercase tracking-widest mb-3">
              Nos Projets
            </p>
            <h2 className="text-3xl md:text-4xl font-black text-primary">
              Des actions concrètes sur le terrain
            </h2>
          </div>
          <Link
            href="/projets"
            className="inline-flex items-center gap-2 text-primary font-semibold text-sm hover:text-accent transition-colors flex-shrink-0"
          >
            Voir tous les projets <ArrowRight size={16} />
          </Link>
        </div>

        {/* Cards */}
        {projects.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {projects.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        ) : (
          <div className="text-center py-16 text-gray-400">
            <p>Aucun projet publié pour le moment.</p>
          </div>
        )}
      </div>
    </section>
  );
}
