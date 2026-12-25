import Link from "next/link";
import { Compass } from "lucide-react";

export const metadata = { title: "Page introuvable – 2A Acteurs de l'Avenir" };

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-6">
      <div className="max-w-md w-full text-center">
        <div className="flex items-end justify-center leading-none mb-6">
          <span className="text-4xl font-black text-primary">2</span>
          <span className="text-4xl font-black text-accent">A</span>
        </div>

        <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-5">
          <Compass size={28} className="text-primary" />
        </div>

        <h1 className="text-5xl font-black text-gray-800 mb-2">404</h1>
        <p className="text-lg font-semibold text-gray-700 mb-2">Page introuvable</p>
        <p className="text-sm text-gray-500 mb-8">
          La page que vous recherchez n&apos;existe pas ou n&apos;est plus disponible.
        </p>

        <div className="flex items-center justify-center gap-3">
          <Link
            href="/dashboard"
            className="inline-flex items-center justify-center px-5 py-2.5 bg-primary text-white text-sm font-semibold rounded-xl hover:bg-primary/90 transition-colors"
          >
            Retour au tableau de bord
          </Link>
          <Link
            href="/"
            className="inline-flex items-center justify-center px-5 py-2.5 bg-white border border-gray-200 text-gray-600 text-sm font-semibold rounded-xl hover:bg-gray-50 transition-colors"
          >
            Accueil
          </Link>
        </div>
      </div>
    </div>
  );
}
