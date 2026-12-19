"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import {
  Calendar, Clock, MapPin, Share2, CalendarPlus, MoreVertical,
  FileText, Calendar as CalendarIcon, Users2, FileCheck2,
  Target, UsersRound, ShieldCheck, Navigation, Mail, Phone, Check, X,
  Loader2, ImageOff, Download, Building2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getToken } from "@/lib/api";

// ─── Types ──────────────────────────────────────────────────────────────────

interface ScheduleItem { id: string; startTime: string; endTime: string | null; title: string }
interface DocumentItem { id: string; name: string; fileType: string; url: string | null; sizeBytes: number | null; createdAt: string }
interface ParticipantItem {
  id: string; role: string | null;
  profile: { id: string; firstName: string | null; lastName: string | null; avatarUrl: string | null };
}

interface EventData {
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
  objectives: string | null;
  targetAudience: string | null;
  recommendedEquipment: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  status: "a_venir" | "en_cours" | "passe";
  registeredCount: number;
  schedule: ScheduleItem[];
  documents: DocumentItem[];
  participants: ParticipantItem[];
  myParticipation: { status: string | null; role: string | null } | null;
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

const STATUS_META: Record<EventData["status"], { label: string; cls: string }> = {
  a_venir: { label: "À venir", cls: "bg-amber-100 text-amber-700" },
  en_cours: { label: "En cours", cls: "bg-blue-100 text-blue-700" },
  passe: { label: "Passé", cls: "bg-gray-100 text-gray-500" },
};

function formatBytes(bytes: number | null) {
  if (!bytes) return null;
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(1)} Mo`;
  return `${Math.round(bytes / 1024)} Ko`;
}

function linesToList(text: string | null): string[] {
  if (!text) return [];
  return text.split("\n").map((l) => l.trim()).filter(Boolean);
}

function googleMapsUrl(location: string) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`;
}

const TABS = [
  { id: "presentation", label: "Présentation", icon: FileText },
  { id: "programme", label: "Programme", icon: CalendarIcon },
  { id: "participants", label: "Participants", icon: Users2 },
  { id: "documents", label: "Documents", icon: FileCheck2 },
] as const;

type TabKey = (typeof TABS)[number]["id"];

function initials(p: { firstName: string | null; lastName: string | null }) {
  return [p.firstName?.[0], p.lastName?.[0]].filter(Boolean).join("").toUpperCase() || "M";
}

function fullName(p: { firstName: string | null; lastName: string | null }) {
  return [p.firstName, p.lastName].filter(Boolean).join(" ") || "Membre";
}

// ─── Main page ──────────────────────────────────────────────────────────────

export default function EventDetailPage({ event }: { event: EventData }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<TabKey>("presentation");
  const [actionError, setActionError] = useState("");

  const isRegistered = event.myParticipation?.status === "inscrit";
  const isFull = event.capacity !== null && event.registeredCount >= event.capacity && !isRegistered;
  const status = STATUS_META[event.status];

  const registerMutation = useMutation({
    mutationFn: () => apiFetch(`/events/${event.id}/register`, { method: "POST" }),
    onSuccess: () => {
      setActionError("");
      router.refresh();
      queryClient.invalidateQueries({ queryKey: ["events"] });
    },
    onError: (err: unknown) => setActionError(err instanceof Error ? err.message : "Erreur"),
  });

  const unregisterMutation = useMutation({
    mutationFn: () => apiFetch(`/events/${event.id}/register`, { method: "DELETE" }),
    onSuccess: () => {
      setActionError("");
      router.refresh();
      queryClient.invalidateQueries({ queryKey: ["events"] });
    },
    onError: (err: unknown) => setActionError(err instanceof Error ? err.message : "Erreur"),
  });

  const pending = registerMutation.isPending || unregisterMutation.isPending;
  const start = new Date(event.startDate);
  const end = event.endDate ? new Date(event.endDate) : null;
  const sameDay = end && start.toDateString() === end.toDateString();

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-gray-800">{event.title}</h1>
          <div className="flex flex-wrap items-center gap-3 mt-2">
            <span className={cn("text-xs font-semibold px-2.5 py-1 rounded-full", status.cls)}>{status.label}</span>
            {event.category && (
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-primary/10 text-primary">{event.category}</span>
            )}
            <span className="flex items-center gap-1.5 text-sm text-gray-500">
              <Calendar size={14} /> {format(start, "EEE d MMM yyyy", { locale: fr })}
            </span>
            <span className="flex items-center gap-1.5 text-sm text-gray-500">
              <Clock size={14} />
              {end && !sameDay
                ? `${format(start, "d MMM", { locale: fr })} – ${format(end, "d MMM yyyy", { locale: fr })}`
                : `${format(start, "HH:mm")}${end ? ` – ${format(end, "HH:mm")}` : ""}`}
            </span>
            {event.location && (
              <span className="flex items-center gap-1.5 text-sm text-gray-500">
                <MapPin size={14} /> {event.location}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            type="button"
            className="flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
          >
            <Share2 size={14} /> Partager
          </button>
          <button
            type="button"
            className="flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
          >
            <CalendarPlus size={14} /> Ajouter au calendrier
          </button>
          <button type="button" aria-label="Actions" className="p-2.5 rounded-xl text-gray-400 hover:text-gray-600 hover:bg-gray-50 transition-colors">
            <MoreVertical size={16} />
          </button>
        </div>
      </div>

      <div className="flex gap-6 items-start min-w-0">
        {/* ── Main column ── */}
        <div className="flex-1 min-w-0 space-y-5">
          {/* Cover image */}
          <div className="relative h-72 rounded-2xl overflow-hidden bg-gray-100 flex items-center justify-center">
            {event.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={event.imageUrl} alt={event.title} className="w-full h-full object-cover" />
            ) : (
              <ImageOff size={32} className="text-gray-300" />
            )}
          </div>

          {/* Tabs */}
          <div className="flex items-center gap-1 border-b border-gray-100 overflow-x-auto">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={cn(
                  "flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors whitespace-nowrap",
                  tab === t.id ? "border-primary text-primary font-semibold" : "border-transparent text-gray-500 hover:text-gray-700"
                )}
              >
                <t.icon size={15} />
                {t.label}
                {t.id === "participants" && ` (${event.registeredCount})`}
                {t.id === "documents" && ` (${event.documents.length})`}
              </button>
            ))}
          </div>

          {/* Tab content */}
          {tab === "presentation" && (
            <div className="space-y-5">
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                <h2 className="text-lg font-bold text-gray-800 mb-3">À propos de l&apos;événement</h2>
                <p className="text-sm text-gray-600 whitespace-pre-line">
                  {event.description ?? "Aucune description fournie pour cet événement."}
                </p>
              </div>

              {(event.objectives || event.targetAudience || event.recommendedEquipment) && (
                <div className="grid sm:grid-cols-2 gap-4">
                  {event.objectives && (
                    <div className="bg-gray-50 rounded-2xl p-5">
                      <h3 className="flex items-center gap-2 text-sm font-bold text-gray-800 mb-3">
                        <Target size={16} className="text-primary" /> Objectifs
                      </h3>
                      <ul className="space-y-2">
                        {linesToList(event.objectives).map((line, i) => (
                          <li key={i} className="flex items-start gap-2 text-sm text-gray-600">
                            <Check size={14} className="text-green-600 mt-0.5 flex-shrink-0" /> {line}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <div className="space-y-4">
                    {event.targetAudience && (
                      <div className="bg-gray-50 rounded-2xl p-5">
                        <h3 className="flex items-center gap-2 text-sm font-bold text-gray-800 mb-2">
                          <UsersRound size={16} className="text-primary" /> Public concerné
                        </h3>
                        <p className="text-sm text-gray-600">{event.targetAudience}</p>
                      </div>
                    )}
                    {event.recommendedEquipment && (
                      <div className="bg-gray-50 rounded-2xl p-5">
                        <h3 className="flex items-center gap-2 text-sm font-bold text-gray-800 mb-2">
                          <ShieldCheck size={16} className="text-primary" /> Équipement recommandé
                        </h3>
                        <p className="text-sm text-gray-600">{event.recommendedEquipment}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {event.schedule.length > 0 && (
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                  <h3 className="flex items-center gap-2 text-sm font-bold text-gray-800 mb-4">
                    <CalendarIcon size={16} className="text-primary" /> Programme de la journée
                  </h3>
                  <ul className="space-y-3">
                    {event.schedule.map((s) => (
                      <li key={s.id} className="flex items-start gap-4">
                        <span className="text-xs font-semibold text-gray-500 bg-gray-50 rounded-lg px-2.5 py-1 flex-shrink-0 w-24 text-center">
                          {s.startTime}{s.endTime ? ` – ${s.endTime}` : ""}
                        </span>
                        <span className="flex items-center gap-2 text-sm text-gray-700">
                          <span className="w-1.5 h-1.5 rounded-full bg-primary flex-shrink-0" /> {s.title}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {tab === "programme" && (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
              <h2 className="text-lg font-bold text-gray-800 mb-4">Programme</h2>
              {event.schedule.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-10">Aucun programme détaillé n&apos;a été publié pour cet événement.</p>
              ) : (
                <ul className="space-y-3">
                  {event.schedule.map((s) => (
                    <li key={s.id} className="flex items-start gap-4 p-3 rounded-xl hover:bg-gray-50 transition-colors">
                      <span className="text-xs font-semibold text-primary bg-primary/10 rounded-lg px-2.5 py-1.5 flex-shrink-0 w-24 text-center">
                        {s.startTime}{s.endTime ? ` – ${s.endTime}` : ""}
                      </span>
                      <span className="text-sm text-gray-700 pt-1">{s.title}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {tab === "participants" && (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              {event.participants.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-16">Aucun participant inscrit pour le moment.</p>
              ) : (
                <ul className="divide-y divide-gray-50">
                  {event.participants.map((p) => (
                    <li key={p.id} className="flex items-center gap-3 p-4">
                      <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 overflow-hidden">
                        {p.profile.avatarUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={p.profile.avatarUrl} alt={fullName(p.profile)} className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-primary text-xs font-bold">{initials(p.profile)}</span>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-gray-700 truncate">{fullName(p.profile)}</p>
                      </div>
                      <span className="text-xs font-medium text-gray-500 bg-gray-100 px-2.5 py-1 rounded-full">
                        {p.role ?? "Participant"}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {tab === "documents" && (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              {event.documents.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-16">Aucun document partagé pour cet événement.</p>
              ) : (
                <ul className="divide-y divide-gray-50">
                  {event.documents.map((d) => (
                    <li key={d.id} className="flex items-center gap-3 p-4">
                      <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <FileText size={16} className="text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-gray-700 truncate">{d.name}</p>
                        <p className="text-xs text-gray-400">
                          {d.fileType}{formatBytes(d.sizeBytes) ? ` · ${formatBytes(d.sizeBytes)}` : ""}
                        </p>
                      </div>
                      {d.url ? (
                        <a
                          href={d.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2 rounded-lg text-gray-400 hover:text-primary hover:bg-gray-50 transition-colors flex-shrink-0"
                          aria-label={`Télécharger ${d.name}`}
                        >
                          <Download size={15} />
                        </a>
                      ) : (
                        <span className="text-xs text-gray-300 flex-shrink-0">Indisponible</span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* ── Sidebar ── */}
        <aside className="w-80 flex-shrink-0 space-y-4">
          {/* Ma participation */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-gray-800">Ma participation</h3>
              {isRegistered && (
                <span className="flex items-center gap-1 text-xs font-semibold text-green-700 bg-green-50 px-2.5 py-1 rounded-full">
                  <Check size={12} /> Inscrit
                </span>
              )}
            </div>

            {actionError && (
              <div role="alert" className="flex items-center gap-2 bg-red-50 border border-red-100 rounded-xl px-3 py-2 text-xs text-red-600 mb-3">
                {actionError}
              </div>
            )}

            {isRegistered && (
              <div className="flex items-center gap-2 text-sm text-gray-600 mb-4">
                <Users2 size={15} className="text-gray-400" />
                <div>
                  <p className="text-xs text-gray-400">Votre rôle</p>
                  <p className="font-semibold text-gray-700">{event.myParticipation?.role ?? "Participant"}</p>
                </div>
              </div>
            )}

            {event.status === "passe" ? (
              <p className="text-xs text-gray-400 text-center py-2">Cet événement est terminé.</p>
            ) : isRegistered ? (
              <button
                type="button"
                onClick={() => unregisterMutation.mutate()}
                disabled={pending}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 border border-gray-200 text-gray-600 text-sm font-semibold rounded-xl hover:bg-gray-50 transition-colors disabled:opacity-60"
              >
                {unregisterMutation.isPending ? <Loader2 size={14} className="animate-spin" /> : <X size={14} />}
                Annuler mon inscription
              </button>
            ) : isFull ? (
              <button type="button" disabled className="w-full px-4 py-2.5 border border-gray-200 text-gray-400 text-sm font-semibold rounded-xl cursor-not-allowed">
                Complet
              </button>
            ) : (
              <button
                type="button"
                onClick={() => registerMutation.mutate()}
                disabled={pending}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-primary text-white text-sm font-semibold rounded-xl hover:bg-primary/90 transition-colors disabled:opacity-60"
              >
                {registerMutation.isPending ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                S&apos;inscrire
              </button>
            )}
          </div>

          {/* Inscriptions */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-bold text-gray-800">Inscriptions</h3>
              <span className="text-sm font-semibold text-gray-600">
                {event.registeredCount}{event.capacity !== null ? ` / ${event.capacity}` : ""} places
              </span>
            </div>
            {event.capacity !== null && (
              <>
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden mb-3">
                  <div
                    className={cn("h-full rounded-full", isFull || event.registeredCount >= event.capacity ? "bg-green-500" : "bg-primary")}
                    style={{ width: `${Math.min(100, (event.registeredCount / event.capacity) * 100)}%` }}
                  />
                </div>
                {event.registeredCount >= event.capacity && (
                  <span className="flex items-center justify-center gap-1.5 w-full bg-green-50 text-green-700 text-xs font-semibold py-2 rounded-xl">
                    <Check size={13} /> Événement complet
                  </span>
                )}
              </>
            )}
          </div>

          {/* Informations pratiques */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <h3 className="text-sm font-bold text-gray-800 mb-4">Informations pratiques</h3>
            <div className="space-y-4">
              {event.location && (
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <MapPin size={15} className="text-gray-400 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-xs text-gray-400">Lieu</p>
                      <p className="text-sm font-medium text-gray-700">{event.location}</p>
                    </div>
                  </div>
                  <a
                    href={googleMapsUrl(event.location)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 text-xs font-semibold text-primary border border-primary/30 rounded-lg px-2.5 py-1.5 hover:bg-primary/5 transition-colors flex-shrink-0"
                  >
                    <Navigation size={12} /> Voir sur la carte
                  </a>
                </div>
              )}
              <div className="flex items-start gap-2.5">
                <Calendar size={15} className="text-gray-400 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-xs text-gray-400">Date</p>
                  <p className="text-sm font-medium text-gray-700">{format(start, "EEEE d MMMM yyyy", { locale: fr })}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Clock size={15} className="text-gray-400 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-xs text-gray-400">Horaires</p>
                  <p className="text-sm font-medium text-gray-700">
                    {format(start, "HH:mm")}{end ? ` – ${format(end, "HH:mm")}` : ""}
                  </p>
                </div>
              </div>
              {(event.contactEmail || event.contactPhone) && (
                <div className="flex items-start gap-2.5">
                  <Mail size={15} className="text-gray-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-xs text-gray-400">Contact</p>
                    {event.contactEmail && <p className="text-sm font-medium text-gray-700">{event.contactEmail}</p>}
                    {event.contactPhone && (
                      <p className="text-sm font-medium text-gray-700 flex items-center gap-1.5">
                        <Phone size={12} className="text-gray-400" /> {event.contactPhone}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Organisé par */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <h3 className="text-sm font-bold text-gray-800 mb-3">Organisé par</h3>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center flex-shrink-0">
                <Building2 size={18} className="text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-800 truncate">Acteurs de l&apos;Avenir</p>
                <p className="text-xs text-gray-400">Association à but non lucratif</p>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
