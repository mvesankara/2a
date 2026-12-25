"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import {
  Search, ChevronDown, Plus, ImageOff, MapPin, Users2, CalendarDays,
  Star, Check, Eye, FileText, Loader2, AlertCircle, LayoutGrid, Rows3, MoreVertical,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getToken } from "@/lib/api";
import EventCalendar from "./EventCalendar";

// ─── Types ──────────────────────────────────────────────────────────────────

interface EventItem {
  id: string;
  title: string;
  description: string | null;
  location: string | null;
  category: string | null;
  format: string | null;
  imageUrl: string | null;
  startDate: string;
  endDate: string | null;
  capacity: number | null;
  isFeatured: boolean;
  registeredCount: number;
  myStatus: string | null;
  status: "a_venir" | "en_cours" | "passe";
}

interface ApiResponse {
  events: EventItem[];
  stats: { total: number; a_venir: number; en_cours: number; passe: number };
  categories: string[];
  locations: string[];
  calendarEvents: { id: string; title: string; startDate: string; status: EventItem["status"] }[];
  myRegistrationsCount: number;
}

// ─── Helpers ────────────────────────────────────────────────────────────────

async function apiFetch(path: string, opts?: RequestInit) {
  const token = getToken();
  const res = await fetch(`/api${path}`, {
    ...opts,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...opts?.headers,
    },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: "Erreur réseau" }));
    throw new Error(typeof err.error === "string" ? err.error : "Erreur");
  }
  return res.json();
}

const STATUS_META: Record<EventItem["status"], { label: string; cls: string }> = {
  a_venir: { label: "À venir", cls: "bg-amber-100 text-amber-700" },
  en_cours: { label: "En cours", cls: "bg-blue-100 text-blue-700" },
  passe: { label: "Passé", cls: "bg-gray-100 text-gray-500" },
};

function formatDateRange(startIso: string, endIso: string | null) {
  const start = new Date(startIso);
  const end = endIso ? new Date(endIso) : null;
  const sameDay = end && start.toDateString() === end.toDateString();

  if (!end) {
    return `${format(start, "EEE d MMM yyyy", { locale: fr })} · ${format(start, "HH:mm")}`;
  }
  if (sameDay) {
    return `${format(start, "EEE d MMM yyyy", { locale: fr })} · ${format(start, "HH:mm")} – ${format(end, "HH:mm")}`;
  }
  return `${format(start, "d MMM", { locale: fr })} – ${format(end, "d MMM yyyy", { locale: fr })}`;
}

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

const SORT_OPTIONS = [
  { value: "date_asc", label: "Date (plus proche)" },
  { value: "date_desc", label: "Date (plus lointaine)" },
  { value: "name", label: "Nom A→Z" },
];

type TabKey = "all" | "a_venir" | "en_cours" | "passe";

// ─── Filter dropdown ────────────────────────────────────────────────────────

function FilterSelect({
  label, value, options, onChange,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
}) {
  return (
    <div className="relative">
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="appearance-none pl-3 pr-8 py-2 text-sm border border-gray-200 rounded-xl text-gray-600 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary/30 cursor-pointer"
      >
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
    </div>
  );
}

// ─── Registration button ────────────────────────────────────────────────────

function RegisterButton({
  event, onRegister, onUnregister, pending,
}: {
  event: EventItem;
  onRegister: () => void;
  onUnregister: () => void;
  pending: boolean;
}) {
  if (event.status === "passe") {
    return (
      <button
        type="button"
        disabled
        className="w-full flex items-center justify-center gap-2 px-4 py-2 border border-gray-200 text-gray-500 text-sm font-semibold rounded-xl"
      >
        <FileText size={14} /> Voir le compte rendu
      </button>
    );
  }

  const isFull = event.capacity !== null && event.registeredCount >= event.capacity && event.myStatus !== "inscrit";

  if (event.myStatus === "inscrit") {
    return (
      <button
        type="button"
        onClick={onUnregister}
        disabled={pending}
        className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-green-50 text-green-700 border border-green-200 text-sm font-semibold rounded-xl hover:bg-green-100 transition-colors disabled:opacity-60"
      >
        {pending ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />} Inscrit
      </button>
    );
  }

  if (isFull) {
    return (
      <button
        type="button"
        disabled
        className="w-full flex items-center justify-center gap-2 px-4 py-2 border border-gray-200 text-gray-400 text-sm font-semibold rounded-xl cursor-not-allowed"
      >
        Complet
      </button>
    );
  }

  if (event.status === "en_cours") {
    return (
      <Link
        href={`/dashboard/evenements/${event.id}`}
        className="w-full flex items-center justify-center gap-2 px-4 py-2 border border-primary/30 text-primary text-sm font-semibold rounded-xl hover:bg-primary/5 transition-colors"
      >
        <Eye size={14} /> Voir le détail
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={onRegister}
      disabled={pending}
      className="w-full flex items-center justify-center gap-2 px-4 py-2 border border-primary text-primary text-sm font-semibold rounded-xl hover:bg-primary hover:text-white transition-colors disabled:opacity-60"
    >
      {pending ? <Loader2 size={14} className="animate-spin" /> : <Users2 size={14} />} S&apos;inscrire
    </button>
  );
}

// ─── Event card ─────────────────────────────────────────────────────────────

function EventCard({
  event, onRegister, onUnregister, pendingId,
}: {
  event: EventItem;
  onRegister: (id: string) => void;
  onUnregister: (id: string) => void;
  pendingId: string | null;
}) {
  const status = STATUS_META[event.status];
  const start = new Date(event.startDate);
  const multiDay = event.endDate && new Date(event.endDate).toDateString() !== start.toDateString();

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden hover:shadow-md transition-shadow flex flex-col">
      <div className="relative h-36 bg-gray-100 flex items-center justify-center">
        {event.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={event.imageUrl} alt={event.title} className="w-full h-full object-cover" />
        ) : (
          <ImageOff size={24} className="text-gray-300" />
        )}
        <div className="absolute top-3 left-3 flex flex-col items-center justify-center w-11 h-11 rounded-lg bg-white shadow">
          <span className="text-[9px] font-bold uppercase text-gray-500 leading-none">
            {format(start, "MMM", { locale: fr })}
          </span>
          <span className="text-sm font-black text-gray-800 leading-none mt-0.5">{format(start, "d")}</span>
        </div>
        <span className={cn("absolute top-3 right-3 text-[11px] font-semibold px-2.5 py-1 rounded-full", status.cls)}>
          {status.label}
        </span>
      </div>

      <div className="p-4 flex-1 flex flex-col">
        <h3 className="font-semibold text-gray-800 mb-2 line-clamp-2">{event.title}</h3>

        <div className="space-y-1.5 text-xs text-gray-500 mb-3 flex-1">
          {event.location && (
            <p className="flex items-center gap-1.5"><MapPin size={12} className="flex-shrink-0" /> {event.location}</p>
          )}
          <p className="flex items-center gap-1.5">
            <CalendarDays size={12} className="flex-shrink-0" />
            {multiDay ? "Événement sur plusieurs jours" : formatDateRange(event.startDate, event.endDate)}
          </p>
          {event.capacity !== null ? (
            <p className="flex items-center gap-1.5">
              <Users2 size={12} className="flex-shrink-0" /> {event.registeredCount} / {event.capacity} places
            </p>
          ) : (
            event.status === "passe" && (
              <p className="flex items-center gap-1.5"><Users2 size={12} className="flex-shrink-0" /> {event.registeredCount} participants</p>
            )
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="flex-1">
            <RegisterButton
              event={event}
              pending={pendingId === event.id}
              onRegister={() => onRegister(event.id)}
              onUnregister={() => onUnregister(event.id)}
            />
          </div>
          <button type="button" aria-label="Actions" className="p-2 rounded-xl text-gray-400 hover:text-gray-600 hover:bg-gray-50 transition-colors flex-shrink-0">
            <MoreVertical size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Featured carousel ──────────────────────────────────────────────────────

function FeaturedEvent({ event, onRegister, pending }: { event: EventItem; onRegister: (id: string) => void; pending: boolean }) {
  return (
    <div className="relative rounded-2xl overflow-hidden bg-primary text-white flex flex-col md:flex-row min-h-[220px]">
      <div className="relative w-full md:w-80 h-44 md:h-auto flex-shrink-0 bg-primary-light/40">
        {event.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={event.imageUrl} alt={event.title} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center"><ImageOff size={28} className="text-white/30" /></div>
        )}
      </div>
      <div className="flex-1 p-6 flex flex-col justify-center gap-3">
        <span className="inline-flex items-center gap-1.5 w-fit bg-green-500/90 text-white text-xs font-semibold px-3 py-1 rounded-full">
          <Star size={12} /> Événement phare
        </span>
        <p className="text-sm text-white/80 flex items-center gap-1.5">
          <CalendarDays size={13} /> {capitalize(formatDateRange(event.startDate, event.endDate))}
        </p>
        <h2 className="text-2xl font-bold">{event.title}</h2>
        {event.description && <p className="text-sm text-white/70 max-w-xl">{event.description}</p>}
        <div className="flex flex-wrap items-center gap-4 text-sm text-white/80">
          {event.location && <span className="flex items-center gap-1.5"><MapPin size={14} /> {event.location}</span>}
          {event.capacity !== null && <span className="flex items-center gap-1.5"><Users2 size={14} /> {event.capacity} places</span>}
        </div>
        {event.myStatus === "inscrit" ? (
          <span className="inline-flex items-center gap-2 w-fit bg-white/15 text-white text-sm font-semibold px-5 py-2.5 rounded-xl">
            <Check size={15} /> Vous êtes inscrit
          </span>
        ) : (
          <button
            type="button"
            onClick={() => onRegister(event.id)}
            disabled={pending}
            className="inline-flex items-center gap-2 w-fit bg-accent text-white text-sm font-semibold px-5 py-2.5 rounded-xl hover:bg-accent/90 transition-colors disabled:opacity-60"
          >
            {pending ? <Loader2 size={15} className="animate-spin" /> : null}
            S&apos;inscrire maintenant <ChevronDown size={14} className="-rotate-90" />
          </button>
        )}
      </div>
    </div>
  );
}

// ─── Main page ──────────────────────────────────────────────────────────────

export default function EventsPage({ canCreateEvent }: { canCreateEvent: boolean }) {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<TabKey>("all");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [location, setLocation] = useState("");
  const [eventFormat, setEventFormat] = useState("");
  const [sort, setSort] = useState("date_asc");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [pendingId, setPendingId] = useState<string | null>(null);

  const queryKey = useMemo(
    () => ["events", tab, search, category, location, eventFormat],
    [tab, search, category, location, eventFormat]
  );

  const { data, isLoading, isError, error, refetch, isFetching } = useQuery<ApiResponse>({
    queryKey,
    queryFn: () => {
      const p = new URLSearchParams({ tab });
      if (search) p.set("search", search);
      if (category) p.set("category", category);
      if (location) p.set("location", location);
      if (eventFormat) p.set("format", eventFormat);
      return apiFetch(`/events?${p}`);
    },
    placeholderData: (prev) => prev,
  });

  const registerMutation = useMutation({
    mutationFn: (eventId: string) => apiFetch(`/events/${eventId}/register`, { method: "POST" }),
    onMutate: (eventId) => setPendingId(eventId),
    onSettled: () => setPendingId(null),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["events"] }),
  });

  const unregisterMutation = useMutation({
    mutationFn: (eventId: string) => apiFetch(`/events/${eventId}/register`, { method: "DELETE" }),
    onMutate: (eventId) => setPendingId(eventId),
    onSettled: () => setPendingId(null),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["events"] }),
  });

  const events = useMemo(() => data?.events ?? [], [data]);
  const stats = data?.stats ?? { total: 0, a_venir: 0, en_cours: 0, passe: 0 };
  const categories = data?.categories ?? [];
  const locations = data?.locations ?? [];

  const featuredEvent = useMemo(
    () => events.find((e) => e.isFeatured && e.status !== "passe") ?? null,
    [events]
  );

  const regularEvents = useMemo(() => {
    const list = featuredEvent ? events.filter((e) => e.id !== featuredEvent.id) : events;
    const sorted = [...list];
    switch (sort) {
      case "date_desc":
        sorted.sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime());
        break;
      case "name":
        sorted.sort((a, b) => a.title.localeCompare(b.title));
        break;
      default:
        sorted.sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());
    }
    return sorted;
  }, [events, featuredEvent, sort]);

  const upcoming = useMemo(
    () => [...events].filter((e) => e.status !== "passe").sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime()).slice(0, 3),
    [events]
  );

  const myEvents = useMemo(() => events.filter((e) => e.myStatus === "inscrit"), [events]);

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center gap-3">
        <AlertCircle size={28} className="text-red-400" />
        <p className="text-sm font-semibold text-red-600">Impossible de charger les événements</p>
        <p className="text-xs text-gray-400">{error instanceof Error ? error.message : "Erreur inconnue"}</p>
        <button
          type="button"
          onClick={() => refetch()}
          className="mt-2 px-4 py-2 text-sm font-semibold bg-primary text-white rounded-xl hover:bg-primary/90 transition-colors"
        >
          Réessayer
        </button>
      </div>
    );
  }

  return (
    <div className="flex gap-6 min-h-0">
      {/* ── Main column ── */}
      <div className="flex-1 min-w-0 space-y-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-gray-800">Événements</h1>
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-primary/10 text-primary">
                {stats.total} événement{stats.total > 1 ? "s" : ""}
              </span>
            </div>
            <p className="text-sm text-gray-500 mt-1">
              Découvrez, participez et suivez les événements de l&apos;association.
            </p>
          </div>
        </div>

        {/* Featured event */}
        {isLoading ? (
          <div className="rounded-2xl bg-gray-100 animate-pulse h-56" />
        ) : featuredEvent ? (
          <FeaturedEvent
            event={featuredEvent}
            onRegister={(id) => registerMutation.mutate(id)}
            pending={pendingId === featuredEvent.id}
          />
        ) : null}

        {/* Tabs + create button */}
        <div className="flex items-center justify-between gap-4 border-b border-gray-100">
          <div className="flex items-center gap-1">
            {[
              { key: "all" as const, label: `Tous (${stats.total})` },
              { key: "a_venir" as const, label: `À venir (${stats.a_venir})` },
              { key: "en_cours" as const, label: `En cours (${stats.en_cours})` },
              { key: "passe" as const, label: `Passés (${stats.passe})` },
            ].map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={cn(
                  "px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors whitespace-nowrap",
                  tab === t.key ? "border-primary text-primary font-semibold" : "border-transparent text-gray-500 hover:text-gray-700"
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
          {canCreateEvent && (
            <Link
              href="/dashboard/evenements/nouveau"
              className="mb-2 flex items-center gap-2 px-4 py-2.5 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primary/90 transition-colors shadow-sm flex-shrink-0"
            >
              <Plus size={15} /> Créer un événement
            </Link>
          )}
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher un événement..."
              aria-label="Rechercher un événement"
              className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>
          <FilterSelect label="Filtrer par catégorie" value={category} onChange={setCategory}
            options={[{ value: "", label: "Catégorie" }, ...categories.map((c) => ({ value: c, label: c }))]} />
          <FilterSelect label="Filtrer par lieu" value={location} onChange={setLocation}
            options={[{ value: "", label: "Lieu" }, ...locations.map((l) => ({ value: l, label: l }))]} />
          <FilterSelect label="Filtrer par format" value={eventFormat} onChange={setEventFormat}
            options={[{ value: "", label: "Format" }, { value: "presentiel", label: "Présentiel" }, { value: "virtuel", label: "Virtuel" }, { value: "hybride", label: "Hybride" }]} />
          <FilterSelect label="Trier par" value={sort} onChange={setSort} options={SORT_OPTIONS} />

          <div className="flex items-center gap-1 ml-auto bg-gray-100 rounded-xl p-1">
            <button
              type="button"
              onClick={() => setView("grid")}
              aria-label="Vue grille"
              aria-pressed={view === "grid"}
              className={cn("p-1.5 rounded-lg transition-colors", view === "grid" ? "bg-white shadow-sm text-primary" : "text-gray-400")}
            >
              <LayoutGrid size={16} />
            </button>
            <button
              type="button"
              onClick={() => setView("list")}
              aria-label="Vue liste"
              aria-pressed={view === "list"}
              className={cn("p-1.5 rounded-lg transition-colors", view === "list" ? "bg-white shadow-sm text-primary" : "text-gray-400")}
            >
              <Rows3 size={16} />
            </button>
          </div>
        </div>

        {/* List */}
        {isLoading ? (
          <div className={cn("grid gap-4", view === "grid" ? "sm:grid-cols-2 lg:grid-cols-3" : "grid-cols-1")}>
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-64 rounded-2xl bg-gray-100 animate-pulse" />
            ))}
          </div>
        ) : regularEvents.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-gray-100 shadow-sm text-center">
            <CalendarDays size={32} className="text-gray-200 mb-3" />
            <p className="text-sm font-medium text-gray-500">Aucun événement ne correspond à ces filtres.</p>
            {canCreateEvent && (
              <Link
                href="/dashboard/evenements/nouveau"
                className="mt-3 text-sm text-primary font-semibold hover:underline"
              >
                Créer le premier événement
              </Link>
            )}
          </div>
        ) : (
          <div
            className={cn(
              "grid gap-4",
              view === "grid" ? "sm:grid-cols-2 lg:grid-cols-3" : "grid-cols-1",
              isFetching && "opacity-60 pointer-events-none transition-opacity"
            )}
          >
            {regularEvents.map((e) => (
              <EventCard
                key={e.id}
                event={e}
                pendingId={pendingId}
                onRegister={(id) => registerMutation.mutate(id)}
                onUnregister={(id) => unregisterMutation.mutate(id)}
              />
            ))}
          </div>
        )}
      </div>

      {/* ── Sidebar ── */}
      <aside className="w-80 flex-shrink-0 space-y-4 hidden xl:flex xl:flex-col">
        <EventCalendar events={data?.calendarEvents ?? []} />

        {/* Prochains événements */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-gray-800">Prochains événements</h3>
            <button type="button" onClick={() => setTab("a_venir")} className="text-xs text-primary font-semibold hover:underline">
              Voir tout
            </button>
          </div>
          {upcoming.length === 0 ? (
            <p className="text-xs text-gray-400 text-center py-4">Aucun événement à venir.</p>
          ) : (
            <ul className="space-y-3">
              {upcoming.map((e) => (
                <li key={e.id} className="flex items-start gap-3">
                  <div className="flex flex-col items-center justify-center w-10 h-10 rounded-lg bg-primary/5 text-primary flex-shrink-0">
                    <span className="text-[10px] font-bold uppercase leading-none">{format(new Date(e.startDate), "MMM", { locale: fr })}</span>
                    <span className="text-sm font-black leading-none mt-0.5">{format(new Date(e.startDate), "d")}</span>
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-gray-700 truncate">{e.title}</p>
                    {e.location && <p className="text-[11px] text-gray-400 truncate">{e.location}</p>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Mes inscriptions */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-gray-800">Mes inscriptions</h3>
              {myEvents.length > 0 && (
                <span className="w-5 h-5 flex items-center justify-center rounded-full bg-accent text-white text-[10px] font-bold">
                  {myEvents.length}
                </span>
              )}
            </div>
            {myEvents.length > 0 && (
              <button type="button" onClick={() => setTab("all")} className="text-xs text-primary font-semibold hover:underline">
                Voir tout
              </button>
            )}
          </div>
          {myEvents.length === 0 ? (
            <p className="text-xs text-gray-400 text-center py-4">Vous n&apos;êtes inscrit à aucun événement.</p>
          ) : (
            <div className="space-y-3">
              {myEvents.slice(0, 3).map((e) => (
                <div key={e.id} className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <CalendarDays size={14} className="text-primary" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-gray-700 truncate">{e.title}</p>
                    <span className="inline-block mt-0.5 text-[10px] font-semibold text-green-700 bg-green-50 px-2 py-0.5 rounded-full">
                      Inscrit
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
