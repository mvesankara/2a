export default function ActualitesLoading() {
  return (
    <div role="status" aria-label="Chargement des actualités" className="animate-pulse">
      <div className="h-[280px] bg-primary/80" />
      <div className="container mx-auto grid gap-6 px-4 py-6 xl:grid-cols-[minmax(0,1fr)_350px] xl:px-6">
        <div className="space-y-6">
          <div className="h-12 rounded-lg bg-gray-100" />
          <div className="h-80 rounded-xl bg-gray-100" />
          <div className="grid gap-6 md:grid-cols-3">
            {[0, 1, 2].map((i) => <div key={i} className="h-56 rounded-xl bg-gray-100" />)}
          </div>
        </div>
        <div className="h-72 rounded-xl bg-gray-100" />
      </div>
    </div>
  );
}
