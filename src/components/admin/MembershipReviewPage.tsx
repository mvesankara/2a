"use client";

import { useEffect, useId, useState } from "react";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { format, formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";
import {
  AlertCircle, ArrowLeft, CheckCircle2, ChevronLeft, ChevronRight, Clock, FileText,
  Loader2, Mail, MapPin, Phone, RotateCcw, Search, ShieldCheck, UserCheck, UserX, Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import {
  ELEVATED_ROLES, REJECTION_REASON_MAX, REJECTION_REASON_MIN, ROLE_LABELS, STATUS_LABELS,
  assignableRoles, displayName, isMemberRole, type MemberRole, type MemberStatus, type ReviewAction,
} from "@/lib/membership-review";

interface Member {
  id: string;
  firstName: string | null;
  lastName: string | null;
  fullName: string | null;
  email: string | null;
  phone: string | null;
  avatarUrl: string | null;
  city: string | null;
  country: string | null;
  address: string | null;
  dateOfBirth: string | null;
  gender: string | null;
  profession: string | null;
  motivation: string | null;
  howDidYouHear: string | null;
  role: string | null;
  status: MemberStatus;
  createdAt: string;
  reviewedAt: string | null;
  rejectionReason: string | null;
  hasIdDocument: boolean;
  reviewedBy: { fullName: string | null; firstName: string | null; lastName: string | null } | null;
}

interface MembersResponse {
  members: Member[];
  counts: Record<MemberStatus, number>;
  page: number;
  pageCount: number;
  total: number;
}

type Tab = MemberStatus | "all";

const TABS: { key: Tab; label: string }[] = [
  { key: "pending", label: "En attente" },
  { key: "approved", label: "Validés" },
  { key: "rejected", label: "Refusés" },
  { key: "all", label: "Tous" },
];

const STATUS_STYLES: Record<MemberStatus, string> = {
  pending: "bg-amber-100 text-amber-700",
  approved: "bg-emerald-100 text-emerald-700",
  rejected: "bg-red-100 text-red-700",
};

function authHeaders(): Record<string, string> {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function initials(m: Member) {
  const name = displayName(m);
  return name.split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? "").join("") || "?";
}

function roleLabel(role: string | null) {
  return isMemberRole(role) ? ROLE_LABELS[role] : "Non défini";
}

function StatusBadge({ status }: { status: MemberStatus }) {
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold", STATUS_STYLES[status])}>
      {STATUS_LABELS[status]}
    </span>
  );
}

function Avatar({ member, size = "md" }: { member: Member; size?: "md" | "lg" }) {
  const cls = size === "lg" ? "h-14 w-14 text-lg" : "h-10 w-10 text-sm";
  if (member.avatarUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={member.avatarUrl} alt="" className={cn("flex-shrink-0 rounded-full object-cover", cls)} />;
  }
  return (
    <span aria-hidden className={cn("flex flex-shrink-0 items-center justify-center rounded-full bg-primary/10 font-bold text-primary", cls)}>
      {initials(member)}
    </span>
  );
}

export default function MembershipReviewPage({ actorRole, actorProfileId }: { actorRole: string; actorProfileId: string }) {
  const [tab, setTab] = useState<Tab>("pending");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Recherche différée pour ne pas interroger l'API à chaque frappe.
  useEffect(() => {
    const t = setTimeout(() => {
      setQuery(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const queryKey = ["admin-members", { tab, query, page }];
  const { data, isLoading, isError, isFetching, refetch } = useQuery<MembersResponse>({
    queryKey,
    queryFn: async () => {
      const params = new URLSearchParams({ status: tab, page: String(page) });
      if (query) params.set("q", query);
      const res = await fetch(`/api/admin/members?${params}`, { headers: authHeaders() });
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? "Chargement impossible");
      return res.json();
    },
    placeholderData: keepPreviousData,
  });

  const members = data?.members ?? [];
  const selected = members.find((m) => m.id === selectedId) ?? null;
  const counts = data?.counts ?? { pending: 0, approved: 0, rejected: 0 };

  function changeTab(next: Tab) {
    setTab(next);
    setPage(1);
    setSelectedId(null);
  }

  return (
    <div className="mx-auto max-w-[1400px]">
      <div className="mb-1 flex items-center gap-3">
        <ShieldCheck className="text-primary" size={26} />
        <h1 className="text-2xl font-black text-gray-800">Adhésions</h1>
        {counts.pending > 0 && (
          <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-700">
            {counts.pending} à traiter
          </span>
        )}
      </div>
      <p className="mb-6 text-sm text-gray-500">
        Examinez les demandes d&apos;adhésion, validez-les en choisissant le rôle du membre, ou refusez-les avec un motif.
      </p>

      {/* Compteurs */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {([
          { key: "pending", label: "En attente", Icon: Clock, cls: "text-amber-600 bg-amber-50" },
          { key: "approved", label: "Membres validés", Icon: UserCheck, cls: "text-emerald-600 bg-emerald-50" },
          { key: "rejected", label: "Demandes refusées", Icon: UserX, cls: "text-red-600 bg-red-50" },
        ] as const).map(({ key, label, Icon, cls }) => (
          <button
            key={key}
            type="button"
            onClick={() => changeTab(key)}
            className={cn(
              "flex items-center gap-4 rounded-2xl border bg-white p-4 text-left transition-shadow hover:shadow-md",
              tab === key ? "border-primary ring-1 ring-primary" : "border-gray-100",
            )}
          >
            <span className={cn("flex h-11 w-11 items-center justify-center rounded-xl", cls)}>
              <Icon size={20} />
            </span>
            <span>
              <span className="block text-2xl font-black text-gray-800">{isLoading ? "–" : counts[key]}</span>
              <span className="text-sm text-gray-500">{label}</span>
            </span>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_420px]">
        {/* Liste */}
        <section className={cn("min-w-0", selected && "hidden lg:block")} aria-label="Liste des demandes">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 rounded-xl border border-gray-100 bg-white p-1" role="tablist">
              {TABS.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.key}
                  onClick={() => changeTab(t.key)}
                  className={cn(
                    "rounded-lg px-3.5 py-1.5 text-sm font-semibold transition-colors",
                    tab === t.key ? "bg-primary text-white" : "text-gray-500 hover:text-gray-700",
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <label className="relative w-full sm:w-72">
              <span className="sr-only">Rechercher un membre</span>
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Nom, e-mail ou ville…"
                className="w-full rounded-xl border border-gray-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </label>
          </div>

          <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white">
            {isLoading ? (
              <ul aria-busy="true" aria-label="Chargement">
                {Array.from({ length: 5 }).map((_, i) => (
                  <li key={i} className="flex animate-pulse items-center gap-4 border-b border-gray-50 p-4 last:border-0">
                    <span className="h-10 w-10 rounded-full bg-gray-100" />
                    <span className="flex-1 space-y-2">
                      <span className="block h-3 w-1/3 rounded bg-gray-100" />
                      <span className="block h-3 w-1/2 rounded bg-gray-100" />
                    </span>
                  </li>
                ))}
              </ul>
            ) : isError ? (
              <div className="flex flex-col items-center gap-3 p-10 text-center" role="alert">
                <AlertCircle className="text-red-500" size={28} />
                <p className="text-sm text-gray-600">Impossible de charger les demandes.</p>
                <button type="button" onClick={() => refetch()} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white">
                  Réessayer
                </button>
              </div>
            ) : members.length === 0 ? (
              <div className="flex flex-col items-center gap-2 p-10 text-center">
                <Users className="text-gray-300" size={32} />
                <p className="font-semibold text-gray-700">
                  {query ? "Aucun résultat pour cette recherche." : tab === "pending" ? "Aucune demande en attente." : "Aucun membre dans cette catégorie."}
                </p>
                {tab === "pending" && !query && <p className="text-sm text-gray-500">Les nouvelles demandes apparaîtront ici.</p>}
              </div>
            ) : (
              <ul className={cn(isFetching && "opacity-60 transition-opacity")}>
                {members.map((m) => (
                  <li key={m.id} className="border-b border-gray-50 last:border-0">
                    <button
                      type="button"
                      onClick={() => setSelectedId(m.id)}
                      aria-current={selectedId === m.id ? "true" : undefined}
                      className={cn(
                        "flex w-full items-center gap-4 p-4 text-left transition-colors hover:bg-gray-50",
                        selectedId === m.id && "bg-primary/5",
                      )}
                    >
                      <Avatar member={m} />
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="truncate font-semibold text-gray-800">{displayName(m)}</span>
                          {tab === "all" && <StatusBadge status={m.status} />}
                        </span>
                        <span className="block truncate text-sm text-gray-500">{m.email}</span>
                        <span className="mt-0.5 flex flex-wrap items-center gap-x-3 text-xs text-gray-400">
                          {(m.city || m.country) && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin size={12} />
                              {[m.city, m.country].filter(Boolean).join(", ")}
                            </span>
                          )}
                          <span>{roleLabel(m.role)}</span>
                          {m.hasIdDocument && (
                            <span className="inline-flex items-center gap-1 text-emerald-600">
                              <FileText size={12} /> Pièce fournie
                            </span>
                          )}
                        </span>
                      </span>
                      <span className="hidden flex-shrink-0 text-right text-xs text-gray-400 sm:block">
                        {formatDistanceToNow(new Date(m.createdAt), { addSuffix: true, locale: fr })}
                      </span>
                      <ChevronRight size={16} className="flex-shrink-0 text-gray-300" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {data && data.pageCount > 1 && (
            <nav className="mt-4 flex items-center justify-between text-sm text-gray-500" aria-label="Pagination">
              <span>
                Page {data.page} sur {data.pageCount} · {data.total} résultat{data.total > 1 ? "s" : ""}
              </span>
              <span className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 bg-white disabled:opacity-40"
                  aria-label="Page précédente"
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  type="button"
                  disabled={page >= data.pageCount}
                  onClick={() => setPage((p) => p + 1)}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 bg-white disabled:opacity-40"
                  aria-label="Page suivante"
                >
                  <ChevronRight size={16} />
                </button>
              </span>
            </nav>
          )}
        </section>

        {/* Détail */}
        <aside className={cn("min-w-0", !selected && "hidden lg:block")} aria-label="Détail de la demande">
          {selected ? (
            <MemberDetail
              key={selected.id}
              member={selected}
              actorRole={actorRole}
              actorProfileId={actorProfileId}
              onBack={() => setSelectedId(null)}
            />
          ) : (
            <div className="sticky top-0 flex flex-col items-center gap-2 rounded-2xl border border-dashed border-gray-200 bg-white p-10 text-center">
              <UserCheck className="text-gray-300" size={32} />
              <p className="text-sm text-gray-500">Sélectionnez une demande pour voir le dossier complet.</p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

function MemberDetail({
  member, actorRole, actorProfileId, onBack,
}: {
  member: Member; actorRole: string; actorProfileId: string; onBack: () => void;
}) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const reasonId = useId();
  const roleId = useId();

  const roles = assignableRoles(actorRole);
  const currentRole = isMemberRole(member.role) ? member.role : null;
  const [role, setRole] = useState<MemberRole>(currentRole && roles.includes(currentRole) ? currentRole : "adherent");
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [pending, setPending] = useState<ReviewAction["action"] | null>(null);

  const isSelf = member.id === actorProfileId;
  const isProtected = actorRole !== "administrateur" && !!currentRole && ELEVATED_ROLES.includes(currentRole);
  const lockedMessage = isSelf
    ? "Vous ne pouvez pas modifier votre propre adhésion."
    : isProtected
      ? "Seul un administrateur peut modifier un membre du bureau ou un administrateur."
      : null;

  async function submit(action: ReviewAction) {
    setPending(action.action);
    try {
      const res = await fetch(`/api/admin/members/${member.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify(action),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        if (body?.field === "reason") setReasonError(body.error);
        toast({ title: "Action impossible", description: body?.error ?? "Réessayez plus tard.", variant: "destructive" });
        if (res.status === 409) queryClient.invalidateQueries({ queryKey: ["admin-members"] });
        return;
      }
      const name = displayName(member);
      const messages: Record<ReviewAction["action"], string> = {
        approve: `${name} est désormais membre.`,
        reject: `La demande de ${name} a été refusée.`,
        change_role: `Le rôle de ${name} a été modifié.`,
        reopen: `La demande de ${name} est de nouveau en attente.`,
      };
      toast({ title: "Enregistré", description: messages[action.action] });
      setRejecting(false);
      setReason("");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin-members"] }),
        queryClient.invalidateQueries({ queryKey: ["sidebar-admin-pending"] }),
      ]);
    } catch {
      toast({ title: "Erreur réseau", description: "Vérifiez votre connexion.", variant: "destructive" });
    } finally {
      setPending(null);
    }
  }

  function confirmReject() {
    const trimmed = reason.trim();
    if (trimmed.length < REJECTION_REASON_MIN) {
      setReasonError(`Indiquez un motif (${REJECTION_REASON_MIN} caractères minimum).`);
      document.getElementById(reasonId)?.focus();
      return;
    }
    setReasonError(null);
    submit({ action: "reject", reason: trimmed });
  }

  const reviewer = member.reviewedBy ? displayName(member.reviewedBy) : null;
  const busy = pending !== null;
  const infos: { label: string; value: string | null; Icon?: React.ElementType; href?: string }[] = [
    { label: "E-mail", value: member.email, Icon: Mail, href: member.email ? `mailto:${member.email}` : undefined },
    { label: "Téléphone", value: member.phone, Icon: Phone, href: member.phone ? `tel:${member.phone.replace(/\s/g, "")}` : undefined },
    { label: "Ville", value: [member.city, member.country].filter(Boolean).join(", ") || null, Icon: MapPin },
    { label: "Adresse", value: member.address },
    { label: "Date de naissance", value: member.dateOfBirth ? format(new Date(member.dateOfBirth), "d MMMM yyyy", { locale: fr }) : null },
    { label: "Genre", value: member.gender },
    { label: "Profession", value: member.profession },
  ];

  return (
    <div className="sticky top-0 rounded-2xl border border-gray-100 bg-white">
      <div className="border-b border-gray-100 p-5">
        <button type="button" onClick={onBack} className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-primary lg:hidden">
          <ArrowLeft size={16} /> Retour à la liste
        </button>
        <div className="flex items-center gap-4">
          <Avatar member={member} size="lg" />
          <div className="min-w-0">
            <h2 className="truncate text-lg font-black text-gray-800">{displayName(member)}</h2>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-gray-500">
              <StatusBadge status={member.status} />
              <span>{roleLabel(member.role)}</span>
              <span>Demande du {format(new Date(member.createdAt), "d MMM yyyy", { locale: fr })}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-5 p-5">
        <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
          {infos.map(({ label, value, Icon, href }) => (
            <div key={label} className="min-w-0">
              <dt className="text-xs font-semibold uppercase tracking-wide text-gray-400">{label}</dt>
              <dd className="mt-0.5 flex items-center gap-1.5 break-words text-gray-800">
                {Icon && value && <Icon size={14} className="flex-shrink-0 text-gray-400" />}
                {value ? (href ? <a href={href} className="truncate text-primary hover:underline">{value}</a> : value) : <span className="text-gray-400">Non renseigné</span>}
              </dd>
            </div>
          ))}
        </dl>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-400">Motivation</h3>
          <p className="mt-1 whitespace-pre-line text-sm text-gray-700">{member.motivation || <span className="text-gray-400">Non renseignée</span>}</p>
          {member.howDidYouHear && <p className="mt-2 text-xs text-gray-500">A connu 2A par : {member.howDidYouHear}</p>}
        </div>

        <div className="flex items-center justify-between gap-3 rounded-xl bg-gray-50 p-3">
          <span className="flex items-center gap-2 text-sm text-gray-700">
            <FileText size={16} className="text-gray-400" /> Pièce d&apos;identité
          </span>
          {member.hasIdDocument ? (
            <a
              href={`/api/membership/id-document/${member.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-semibold text-primary hover:underline"
            >
              Consulter
            </a>
          ) : (
            <span className="text-sm text-gray-400">Non fournie</span>
          )}
        </div>

        {(member.reviewedAt || member.rejectionReason) && (
          <div className={cn("rounded-xl p-3 text-sm", member.status === "rejected" ? "bg-red-50 text-red-800" : "bg-emerald-50 text-emerald-800")}>
            {member.reviewedAt && (
              <p>
                {member.status === "rejected" ? "Refusée" : "Validée"} le {format(new Date(member.reviewedAt), "d MMMM yyyy 'à' HH:mm", { locale: fr })}
                {reviewer && <> par {reviewer}</>}
              </p>
            )}
            {member.rejectionReason && <p className="mt-1">Motif : {member.rejectionReason}</p>}
          </div>
        )}

        {/* Actions */}
        <div className="space-y-3 border-t border-gray-100 pt-5">
          {lockedMessage ? (
            <p className="rounded-xl bg-gray-50 p-3 text-sm text-gray-500">{lockedMessage}</p>
          ) : rejecting ? (
            <div className="space-y-3">
              <label htmlFor={reasonId} className="block text-sm font-semibold text-gray-700">
                Motif du refus <span className="text-red-500">*</span>
              </label>
              <textarea
                id={reasonId}
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value);
                  if (reasonError) setReasonError(null);
                }}
                maxLength={REJECTION_REASON_MAX}
                rows={3}
                aria-invalid={!!reasonError}
                aria-describedby={`${reasonId}-help`}
                placeholder="Ce motif sera communiqué à la personne."
                className={cn(
                  "w-full rounded-xl border px-3 py-2 text-sm outline-none focus:ring-1",
                  reasonError ? "border-red-400 focus:ring-red-400" : "border-gray-200 focus:border-primary focus:ring-primary",
                )}
              />
              <p id={`${reasonId}-help`} className={cn("text-xs", reasonError ? "text-red-600" : "text-gray-400")}>
                {reasonError ?? `${reason.length} / ${REJECTION_REASON_MAX} — le motif est envoyé à la personne.`}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={confirmReject}
                  disabled={busy}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                >
                  {pending === "reject" && <Loader2 size={16} className="animate-spin" />}
                  Confirmer le refus
                </button>
                <button
                  type="button"
                  onClick={() => { setRejecting(false); setReasonError(null); }}
                  disabled={busy}
                  className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50"
                >
                  Annuler
                </button>
              </div>
            </div>
          ) : (
            <>
              <div>
                  <label htmlFor={roleId} className="mb-1 block text-sm font-semibold text-gray-700">
                    {member.status === "approved" ? "Rôle du membre" : "Rôle attribué"}
                  </label>
                  <select
                    id={roleId}
                    value={role}
                    onChange={(e) => setRole(e.target.value as MemberRole)}
                    className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                  >
                    {roles.map((r) => (
                      <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                    ))}
                  </select>
              </div>

              {member.status === "approved" ? (
                <button
                  type="button"
                  onClick={() => submit({ action: "change_role", role })}
                  disabled={busy || role === currentRole}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-light disabled:opacity-50"
                >
                  {pending === "change_role" && <Loader2 size={16} className="animate-spin" />}
                  Enregistrer le rôle
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => submit({ action: "approve", role })}
                  disabled={busy}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {pending === "approve" ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
                  Valider l&apos;adhésion
                </button>
              )}

              <div className="flex gap-2">
                {member.status !== "rejected" && (
                  <button
                    type="button"
                    onClick={() => setRejecting(true)}
                    disabled={busy}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60"
                  >
                    <UserX size={16} />
                    {member.status === "approved" ? "Révoquer l'adhésion" : "Refuser"}
                  </button>
                )}
                {member.status !== "pending" && (
                  <button
                    type="button"
                    onClick={() => submit({ action: "reopen" })}
                    disabled={busy}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-60"
                  >
                    {pending === "reopen" ? <Loader2 size={16} className="animate-spin" /> : <RotateCcw size={16} />}
                    Remettre en attente
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
