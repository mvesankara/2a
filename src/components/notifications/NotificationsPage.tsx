"use client";

import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import {
  Bell, CheckCircle2, ChevronLeft, ChevronRight, FileText, CheckSquare, Users,
  FolderKanban, MessageSquare, CreditCard, Megaphone, Star, MoreVertical,
  Filter, Zap, Mail, Settings, UserCheck,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { NOTIFICATION_TYPE_LABELS, NOTIFICATION_TYPES, type NotificationType } from "@/lib/notifications";

interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  isImportant: boolean;
  relatedEntityId: string | null;
  relatedEntityType: string | null;
  createdAt: string | null;
}

interface NotificationsResponse {
  notifications: NotificationItem[];
  total: number;
  page: number;
  pageSize: number;
  stats: { total: number; unread: number; read: number; important: number };
}

type TabKey = "toutes" | "non_lues" | "lues" | "importantes";

const TABS: { key: TabKey; label: string }[] = [
  { key: "toutes", label: "Toutes" },
  { key: "non_lues", label: "Non lues" },
  { key: "lues", label: "Lues" },
  { key: "importantes", label: "Importantes" },
];

const TYPE_ICONS: Record<string, { icon: React.ElementType; bg: string; cls: string }> = {
  event: { icon: Bell, bg: "bg-blue-50", cls: "text-blue-600" },
  article: { icon: FileText, bg: "bg-primary/10", cls: "text-primary" },
  task: { icon: CheckSquare, bg: "bg-accent/10", cls: "text-accent" },
  invitation: { icon: Users, bg: "bg-green-50", cls: "text-green-600" },
  document: { icon: FolderKanban, bg: "bg-orange-50", cls: "text-orange-500" },
  message: { icon: MessageSquare, bg: "bg-sky-50", cls: "text-sky-600" },
  project: { icon: FolderKanban, bg: "bg-purple-50", cls: "text-purple-600" },
  payment: { icon: CreditCard, bg: "bg-rose-50", cls: "text-rose-600" },
  announcement: { icon: Megaphone, bg: "bg-teal-50", cls: "text-teal-600" },
  membership: { icon: UserCheck, bg: "bg-emerald-50", cls: "text-emerald-600" },
};

const PERIOD_OPTIONS = [
  { value: "all", label: "Toutes les périodes" },
  { value: "today", label: "Aujourd'hui" },
  { value: "week", label: "7 derniers jours" },
  { value: "month", label: "30 derniers jours" },
];

function getAuthHeaders(): Record<string, string> {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function DonutStats({ unread, read, total }: { unread: number; read: number; total: number }) {
  if (total === 0) {
    return (
      <div className="w-28 h-28 rounded-full border-[10px] border-gray-100 flex items-center justify-center flex-shrink-0">
        <span className="text-xs text-gray-400">Aucune</span>
      </div>
    );
  }
  const pctUnread = (unread / total) * 100;
  const pctRead = (read / total) * 100;
  const gradient = `#E6B325 0% ${pctUnread.toFixed(1)}%, #1A4D4F ${pctUnread.toFixed(1)}% ${(pctUnread + pctRead).toFixed(1)}%, #9CA3AF ${(pctUnread + pctRead).toFixed(1)}% 100%`;
  return (
    <div className="relative w-28 h-28 flex-shrink-0">
      <div className="w-28 h-28 rounded-full" style={{ background: `conic-gradient(${gradient})` }} />
      <div className="absolute inset-3 rounded-full bg-white flex flex-col items-center justify-center">
        <span className="text-xl font-black text-gray-800 leading-none">{total}</span>
        <span className="text-[10px] text-gray-400 mt-0.5">Notifications</span>
      </div>
    </div>
  );
}

export default function NotificationsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [tab, setTab] = useState<TabKey>("toutes");
  const [type, setType] = useState<NotificationType | "">("");
  const [period, setPeriod] = useState<"today" | "week" | "month" | "all">("all");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const pageSize = 8;

  const queryKey = ["notifications", { tab, type, period, page, pageSize }];

  const { data, isLoading, isError, refetch } = useQuery<NotificationsResponse>({
    queryKey,
    queryFn: async () => {
      const params = new URLSearchParams({
        tab,
        period,
        page: String(page),
        pageSize: String(pageSize),
      });
      if (type) params.set("type", type);
      const res = await fetch(`/api/notifications?${params.toString()}`, { headers: getAuthHeaders() });
      if (!res.ok) throw new Error("Impossible de charger les notifications");
      return res.json();
    },
  });

  const notifications = useMemo(() => data?.notifications ?? [], [data]);
  const stats = data?.stats ?? { total: 0, unread: 0, read: 0, important: 0 };
  const totalPages = data ? Math.max(1, Math.ceil(data.total / pageSize)) : 1;

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["notifications"] });
    queryClient.invalidateQueries({ queryKey: ["sidebar-unread"] });
  };

  function changeTab(next: TabKey) {
    setTab(next);
    setPage(1);
    setSelected(new Set());
  }

  function toggleSelected(id: string) {
    setSelected((cur) => {
      const next = new Set(cur);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function markRead(id: string, isRead: boolean) {
    const res = await fetch(`/api/notifications/${id}/read`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...getAuthHeaders() },
      body: JSON.stringify({ isRead }),
    });
    if (!res.ok) {
      toast({ title: "Erreur", description: "Action impossible.", variant: "destructive" });
      return;
    }
    invalidate();
  }

  async function toggleImportant(id: string, isImportant: boolean) {
    const res = await fetch(`/api/notifications/${id}/important`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...getAuthHeaders() },
      body: JSON.stringify({ isImportant }),
    });
    if (!res.ok) {
      toast({ title: "Erreur", description: "Action impossible.", variant: "destructive" });
      return;
    }
    invalidate();
  }

  async function deleteNotification(id: string) {
    const res = await fetch(`/api/notifications/${id}`, {
      method: "DELETE",
      headers: getAuthHeaders(),
    });
    if (!res.ok) {
      toast({ title: "Erreur", description: "Suppression impossible.", variant: "destructive" });
      return;
    }
    setSelected((cur) => {
      const next = new Set(cur);
      next.delete(id);
      return next;
    });
    invalidate();
  }

  async function markAllRead() {
    const res = await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...getAuthHeaders() },
      body: JSON.stringify({ action: "mark_all_read" }),
    });
    if (!res.ok) {
      toast({ title: "Erreur", description: "Action impossible.", variant: "destructive" });
      return;
    }
    toast({ title: "Notifications marquées comme lues" });
    invalidate();
  }

  async function bulkMarkRead() {
    await Promise.all(Array.from(selected).map((id) => markRead(id, true)));
    setSelected(new Set());
  }

  async function bulkDelete() {
    await Promise.all(Array.from(selected).map((id) => deleteNotification(id)));
  }

  function handleNotificationClick(n: NotificationItem) {
    if (!n.isRead) markRead(n.id, true);
    if (n.relatedEntityType === "event" && n.relatedEntityId) {
      router.push(`/dashboard/evenements/${n.relatedEntityId}`);
    } else if (n.relatedEntityType === "project" && n.relatedEntityId) {
      router.push(`/dashboard/projets/${n.relatedEntityId}`);
    } else if (n.relatedEntityType === "membership_request") {
      router.push("/dashboard/admin/adhesions");
    } else if (n.relatedEntityType === "membership") {
      router.push("/dashboard/espace-personnel");
    }
  }

  return (
    <div className="max-w-[1400px] mx-auto">
      <div className="flex items-center gap-3 mb-1">
        <Bell className="text-primary" size={26} />
        <h1 className="text-2xl font-black text-gray-800">Mes notifications</h1>
        {stats.unread > 0 && (
          <span className="bg-amber-100 text-amber-700 text-xs font-bold px-2.5 py-1 rounded-full">
            {stats.unread} non lue{stats.unread > 1 ? "s" : ""}
          </span>
        )}
      </div>
      <p className="text-sm text-gray-500 mb-6">
        Restez informé des activités, invitations et mises à jour de vos projets.
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6">
        {/* Main column */}
        <div>
          <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
            <div className="flex items-center gap-1 bg-white border border-gray-100 rounded-xl p-1" role="tablist">
              {TABS.map((t) => (
                <button
                  key={t.key}
                  role="tab"
                  aria-selected={tab === t.key}
                  onClick={() => changeTab(t.key)}
                  className={cn(
                    "px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-colors",
                    tab === t.key ? "bg-primary text-white" : "text-gray-500 hover:text-gray-700"
                  )}
                >
                  {t.label} ({t.key === "toutes" ? stats.total : t.key === "non_lues" ? stats.unread : t.key === "lues" ? stats.read : stats.important})
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={markAllRead}
              disabled={stats.unread === 0}
              className="flex items-center gap-1.5 text-sm font-semibold text-primary border border-primary/30 rounded-xl px-3.5 py-1.5 hover:bg-primary/5 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <CheckCircle2 size={15} /> Tout marquer comme lu
            </button>
          </div>

          {selected.size > 0 && (
            <div className="flex items-center justify-between bg-primary/5 border border-primary/20 rounded-xl px-4 py-2.5 mb-3">
              <span className="text-sm text-primary font-semibold">{selected.size} sélectionnée{selected.size > 1 ? "s" : ""}</span>
              <div className="flex items-center gap-2">
                <button onClick={bulkMarkRead} className="text-xs font-semibold text-gray-600 hover:text-primary px-2 py-1">
                  Marquer comme lues
                </button>
                <button onClick={bulkDelete} className="text-xs font-semibold text-red-500 hover:text-red-600 px-2 py-1">
                  Supprimer
                </button>
              </div>
            </div>
          )}

          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            {isLoading ? (
              <div className="p-10 text-center text-sm text-gray-400">Chargement…</div>
            ) : isError ? (
              <div className="p-10 text-center">
                <p className="text-sm text-gray-500 mb-3">Impossible de charger les notifications.</p>
                <button onClick={() => refetch()} className="text-sm font-semibold text-primary hover:underline">
                  Réessayer
                </button>
              </div>
            ) : notifications.length === 0 ? (
              <div className="p-10 text-center">
                <Bell size={28} className="text-gray-200 mx-auto mb-2" />
                <p className="text-sm text-gray-400">Aucune notification pour ce filtre.</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-50">
                {notifications.map((n) => {
                  const meta = TYPE_ICONS[n.type] ?? { icon: Bell, bg: "bg-gray-50", cls: "text-gray-400" };
                  const Icon = meta.icon;
                  const isNew = n.createdAt ? Date.now() - new Date(n.createdAt).getTime() < 1000 * 60 * 60 : false;
                  return (
                    <div
                      key={n.id}
                      className={cn("flex items-start gap-3 px-4 py-3.5 hover:bg-gray-50/60 transition-colors", !n.isRead && "bg-primary/[0.03]")}
                    >
                      <input
                        type="checkbox"
                        checked={selected.has(n.id)}
                        onChange={() => toggleSelected(n.id)}
                        className="mt-1.5 rounded border-gray-300"
                        aria-label={`Sélectionner ${n.title}`}
                      />
                      <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5", meta.bg)}>
                        <Icon size={16} className={meta.cls} />
                      </div>
                      <button
                        type="button"
                        onClick={() => handleNotificationClick(n)}
                        className="flex-1 min-w-0 text-left"
                      >
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-gray-800">{n.title}</span>
                          {isNew && (
                            <span className="text-[10px] font-bold uppercase text-amber-600 bg-amber-100 px-1.5 py-0.5 rounded">
                              Nouveau
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{n.message}</p>
                      </button>
                      <div className="flex items-center gap-2 flex-shrink-0 mt-1">
                        <span className="text-[11px] text-gray-400 whitespace-nowrap">
                          {n.createdAt ? formatDistanceToNow(new Date(n.createdAt), { addSuffix: true, locale: fr }) : ""}
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleImportant(n.id, !n.isImportant)}
                          aria-label={n.isImportant ? "Retirer des importantes" : "Marquer comme importante"}
                          className="p-1"
                        >
                          <Star size={16} className={n.isImportant ? "fill-amber-400 text-amber-400" : "text-gray-300"} />
                        </button>
                        <div className="relative">
                          <button
                            type="button"
                            onClick={() => setOpenMenuId(openMenuId === n.id ? null : n.id)}
                            aria-label="Actions"
                            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100"
                          >
                            <MoreVertical size={15} />
                          </button>
                          {openMenuId === n.id && (
                            <div className="absolute right-0 top-8 z-10 bg-white border border-gray-100 shadow-lg rounded-xl py-1 w-44 text-sm">
                              <button
                                onClick={() => { markRead(n.id, !n.isRead); setOpenMenuId(null); }}
                                className="w-full text-left px-3 py-1.5 hover:bg-gray-50 text-gray-700"
                              >
                                Marquer comme {n.isRead ? "non lue" : "lue"}
                              </button>
                              <button
                                onClick={() => { deleteNotification(n.id); setOpenMenuId(null); }}
                                className="w-full text-left px-3 py-1.5 hover:bg-gray-50 text-red-500"
                              >
                                Supprimer
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                      {!n.isRead && <div className="w-2 h-2 rounded-full bg-amber-400 flex-shrink-0 mt-2.5" />}
                    </div>
                  );
                })}
              </div>
            )}

            {data && data.total > 0 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-gray-50 text-sm text-gray-500">
                <span>
                  Affichage de {(page - 1) * pageSize + 1} à {Math.min(page * pageSize, data.total)} sur {data.total} notifications
                </span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page <= 1}
                    className="p-1.5 rounded-lg border border-gray-200 disabled:opacity-30"
                    aria-label="Page précédente"
                  >
                    <ChevronLeft size={14} />
                  </button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).slice(0, 5).map((p) => (
                    <button
                      key={p}
                      onClick={() => setPage(p)}
                      className={cn(
                        "w-7 h-7 rounded-lg text-xs font-semibold",
                        p === page ? "bg-primary text-white" : "hover:bg-gray-100 text-gray-600"
                      )}
                    >
                      {p}
                    </button>
                  ))}
                  {totalPages > 5 && <span className="px-1 text-gray-300">…</span>}
                  <button
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page >= totalPages}
                    className="p-1.5 rounded-lg border border-gray-200 disabled:opacity-30"
                    aria-label="Page suivante"
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <h3 className="text-sm font-bold text-gray-800 mb-4">Résumé des notifications</h3>
            <div className="flex items-center gap-4">
              <DonutStats unread={stats.unread} read={stats.read} total={stats.total} />
              <div className="space-y-2 text-sm flex-1">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-gray-500"><span className="w-2 h-2 rounded-full bg-amber-400" /> Non lues</span>
                  <span className="font-bold text-gray-800">{stats.unread}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-gray-500"><span className="w-2 h-2 rounded-full bg-primary" /> Lues</span>
                  <span className="font-bold text-gray-800">{stats.read}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-gray-500"><span className="w-2 h-2 rounded-full bg-gray-400" /> Importantes</span>
                  <span className="font-bold text-gray-800">{stats.important}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <h3 className="text-sm font-bold text-gray-800 mb-3 flex items-center gap-2"><Filter size={15} /> Filtrer les notifications</h3>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Type</label>
            <select
              value={type}
              onChange={(e) => { setType(e.target.value as NotificationType | ""); setPage(1); }}
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm mb-3 bg-white"
            >
              <option value="">Tous les types</option>
              {NOTIFICATION_TYPES.map((t) => (
                <option key={t} value={t}>{NOTIFICATION_TYPE_LABELS[t]}</option>
              ))}
            </select>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Période</label>
            <select
              value={period}
              onChange={(e) => { setPeriod(e.target.value as typeof period); setPage(1); }}
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm mb-4 bg-white"
            >
              {PERIOD_OPTIONS.map((p) => (
                <option key={p.value} value={p.value}>{p.label}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => refetch()}
              className="w-full flex items-center justify-center gap-2 bg-primary text-white text-sm font-semibold rounded-xl py-2.5 hover:bg-primary/90 transition-colors"
            >
              <Filter size={14} /> Appliquer les filtres
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <h3 className="text-sm font-bold text-gray-800 mb-3 flex items-center gap-2"><Zap size={15} className="text-amber-500" /> Actions rapides</h3>
            <div className="space-y-2.5 text-sm">
              <button onClick={markAllRead} className="flex items-center gap-2 text-gray-600 hover:text-primary w-full text-left">
                <Mail size={15} /> Marquer tout comme lu
              </button>
              <button onClick={() => changeTab("importantes")} className="flex items-center gap-2 text-gray-600 hover:text-primary w-full text-left">
                <Star size={15} /> Voir les notifications importantes
              </button>
              <button onClick={() => router.push("/dashboard/parametres")} className="flex items-center gap-2 text-gray-600 hover:text-primary w-full text-left">
                <Settings size={15} /> Paramètres de notifications
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
