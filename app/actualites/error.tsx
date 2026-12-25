"use client";

export default function ActualitesError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div role="alert" className="container mx-auto px-4 py-24 text-center">
      <h1 className="text-2xl font-bold text-primary">Les actualités ne sont pas disponibles</h1>
      <p className="mt-2 text-gray-600">Une erreur est survenue pendant le chargement.</p>
      <button type="button" onClick={reset} className="mt-6 rounded-lg bg-primary px-6 py-2.5 font-semibold text-white hover:bg-primary/90">
        Réessayer
      </button>
    </div>
  );
}
