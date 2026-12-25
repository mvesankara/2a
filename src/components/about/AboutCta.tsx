import Link from "next/link";
import { Heart, UserPlus } from "lucide-react";

export default function AboutCta() {
  return (
    <section className="bg-gradient-to-r from-[#03202C] via-[#06343D] to-[#0B4A50] text-white">
      <div className="container mx-auto flex flex-col gap-6 px-4 py-7 lg:flex-row lg:items-center lg:justify-between xl:px-6">
        <div>
          <h2 className="text-2xl font-bold md:text-3xl">Rejoignez l&apos;aventure 2A</h2>
          <p className="mt-2 text-white/90 md:text-lg">
            Apportez vos compétences, vos idées et votre énergie à des projets qui comptent.
          </p>
        </div>
        <div className="flex flex-col gap-4 sm:flex-row">
          <Link
            href="/devenir-membre"
            className="inline-flex items-center justify-center gap-3 whitespace-nowrap rounded-lg bg-accent px-7 py-3 font-semibold text-[#03202C] transition-colors hover:bg-accent-light"
          >
            <UserPlus size={22} aria-hidden="true" />
            Devenir membre
          </Link>
          <Link
            href="/don"
            className="inline-flex items-center justify-center gap-3 whitespace-nowrap rounded-lg border-2 border-white px-7 py-3 font-semibold transition-colors hover:bg-white hover:text-[#03202C]"
          >
            <Heart size={22} aria-hidden="true" />
            Nous soutenir
          </Link>
        </div>
      </div>
    </section>
  );
}
