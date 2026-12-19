"use client";

import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Folder, FolderPlus, Upload, Search, Share2, MoreVertical, Star, Users2,
  FileText, FileSpreadsheet, FileImage, File as FileIcon, ChevronLeft, ChevronRight,
  Database, Zap, Clock, X, Trash2, FolderInput,
} from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { formatBytes, storageUsagePercent } from "@/lib/documents";

interface DocumentItem {
  id: string;
  name: string;
  fileType: string;
  url: string | null;
  sizeBytes: number | null;
  isPublic: boolean;
  isFavorite: boolean;
  createdAt: string;
  updatedAt: string;
  project: { id: string; name: string } | null;
  event: { id: string; title: string } | null;
  folder: { id: string; name: string } | null;
  owner: { id: string; firstName: string | null; lastName: string | null } | null;
  shares: { profileId: string }[];
}

interface FolderItem {
  id: string;
  name: string;
  _count: { documents: number };
}

interface DocumentsResponse {
  documents: DocumentItem[];
  total: number;
  page: number;
  pageSize: number;
  stats: { documents: number; folders: number; sharedWithMe: number; favorites: number };
  storageUsedBytes: number;
  storageQuotaBytes: number;
}

interface ContactItem {
  id: string;
  firstName: string | null;
  lastName: string | null;
  avatarUrl: string | null;
}

type TabKey = "tous" | "mes_documents" | "partages" | "recents" | "favoris";

const TABS: { key: TabKey; label: string; icon: React.ElementType }[] = [
  { key: "tous", label: "Tous les documents", icon: FileText },
  { key: "mes_documents", label: "Mes documents", icon: Users2 },
  { key: "partages", label: "Partagés avec moi", icon: Share2 },
  { key: "recents", label: "Récents", icon: Clock },
  { key: "favoris", label: "Favoris", icon: Star },
];

const TYPE_META: Record<string, { icon: React.ElementType; bg: string; cls: string }> = {
  PDF: { icon: FileText, bg: "bg-red-50", cls: "text-red-500" },
  DOCX: { icon: FileText, bg: "bg-blue-50", cls: "text-blue-600" },
  XLSX: { icon: FileSpreadsheet, bg: "bg-green-50", cls: "text-green-600" },
  JPG: { icon: FileImage, bg: "bg-purple-50", cls: "text-purple-600" },
  PNG: { icon: FileImage, bg: "bg-purple-50", cls: "text-purple-600" },
};

function getAuthHeaders(): Record<string, string> {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function displayName(p: { firstName: string | null; lastName: string | null } | null): string {
  if (!p) return "—";
  return [p.firstName, p.lastName].filter(Boolean).join(" ") || "Membre";
}

export default function DocumentsPage({ currentProfileId }: { currentProfileId: string }) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [tab, setTab] = useState<TabKey>("tous");
  const [search, setSearch] = useState("");
  const [fileType, setFileType] = useState("");
  const [projectFilter, setProjectFilter] = useState("");
  const [sort, setSort] = useState("recent");
  const [page, setPage] = useState(1);
  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [shareDocId, setShareDocId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const pageSize = 5;

  const { data, isLoading, isError, refetch } = useQuery<DocumentsResponse>({
    queryKey: ["documents", { tab, search, fileType, projectFilter, sort, page }],
    queryFn: async () => {
      const params = new URLSearchParams({ tab, sort, page: String(page), pageSize: String(pageSize) });
      if (search.trim()) params.set("search", search.trim());
      if (fileType) params.set("type", fileType);
      if (projectFilter) params.set("project", projectFilter);
      const res = await fetch(`/api/documents?${params.toString()}`, { headers: getAuthHeaders() });
      if (!res.ok) throw new Error("Impossible de charger les documents");
      return res.json();
    },
  });

  const { data: folders = [] } = useQuery<FolderItem[]>({
    queryKey: ["document-folders"],
    queryFn: async () => {
      const res = await fetch("/api/documents/folders", { headers: getAuthHeaders() });
      if (!res.ok) throw new Error("Impossible de charger les dossiers");
      return res.json();
    },
  });

  const documents = data?.documents ?? [];
  const stats = data?.stats ?? { documents: 0, folders: 0, sharedWithMe: 0, favorites: 0 };
  const storageUsedBytes = data?.storageUsedBytes ?? 0;
  const storageQuotaBytes = data?.storageQuotaBytes ?? 10 * 1024 * 1024 * 1024;
  const totalPages = data ? Math.max(1, Math.ceil(data.total / pageSize)) : 1;

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: ["documents"] });
    queryClient.invalidateQueries({ queryKey: ["document-folders"] });
  }

  function changeTab(t: TabKey) {
    setTab(t);
    setPage(1);
  }

  async function handleUpload(file: File) {
    setUploading(true);
    const form = new FormData();
    form.append("file", file);
    const res = await fetch("/api/documents", { method: "POST", headers: getAuthHeaders(), body: form });
    setUploading(false);
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      toast({ title: "Erreur", description: body.error ?? "Le téléversement a échoué.", variant: "destructive" });
      return;
    }
    toast({ title: "Document téléversé" });
    invalidate();
  }

  async function toggleFavorite(doc: DocumentItem) {
    const res = await fetch(`/api/documents/${doc.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...getAuthHeaders() },
      body: JSON.stringify({ action: "toggle_favorite" }),
    });
    if (!res.ok) {
      toast({ title: "Erreur", description: "Action impossible (propriétaire uniquement).", variant: "destructive" });
      return;
    }
    invalidate();
  }

  async function deleteDocument(id: string) {
    const res = await fetch(`/api/documents/${id}`, { method: "DELETE", headers: getAuthHeaders() });
    if (!res.ok) {
      toast({ title: "Erreur", description: "Suppression impossible (propriétaire uniquement).", variant: "destructive" });
      return;
    }
    toast({ title: "Document supprimé" });
    invalidate();
  }

  async function createFolder(name: string) {
    const res = await fetch("/api/documents/folders", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...getAuthHeaders() },
      body: JSON.stringify({ name }),
    });
    if (!res.ok) {
      toast({ title: "Erreur", description: "Impossible de créer le dossier.", variant: "destructive" });
      return;
    }
    setNewFolderOpen(false);
    toast({ title: "Dossier créé" });
    invalidate();
  }

  const usagePercent = storageUsagePercent(storageUsedBytes, storageQuotaBytes);

  return (
    <div className="max-w-[1400px] mx-auto">
      <div className="flex items-start justify-between flex-wrap gap-4 mb-6">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <Folder className="text-primary" size={26} />
            <h1 className="text-2xl font-black text-gray-800">Mes documents</h1>
          </div>
          <p className="text-sm text-gray-500">Centralisez, organisez et partagez les documents de vos projets et activités.</p>
        </div>
        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) handleUpload(f); e.target.value = ""; }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="flex items-center gap-2 bg-primary text-white text-sm font-semibold rounded-xl px-4 py-2.5 hover:bg-primary/90 transition-colors disabled:opacity-60"
          >
            <Upload size={16} /> {uploading ? "Envoi..." : "Téléverser des documents"}
          </button>
          <button
            type="button"
            onClick={() => setNewFolderOpen(true)}
            className="flex items-center gap-2 bg-white border border-gray-200 text-gray-700 text-sm font-semibold rounded-xl px-4 py-2.5 hover:bg-gray-50 transition-colors"
          >
            <FolderPlus size={16} /> Nouveau dossier
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard icon={Folder} iconBg="bg-green-50" iconCls="text-green-600" value={String(stats.documents)} label="Documents" />
        <StatCard icon={Database} iconBg="bg-blue-50" iconCls="text-blue-600" value={String(stats.folders)} label="Dossiers" />
        <StatCard icon={Users2} iconBg="bg-amber-50" iconCls="text-amber-600" value={String(stats.sharedWithMe)} label="Partagés avec moi" />
        <StatCard icon={Star} iconBg="bg-yellow-50" iconCls="text-yellow-500" value={String(stats.favorites)} label="Favoris" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6">
        <div>
          <div className="flex items-center gap-1 bg-white border border-gray-100 rounded-xl p-1 mb-4 overflow-x-auto" role="tablist">
            {TABS.map((t) => (
              <button
                key={t.key}
                role="tab"
                aria-selected={tab === t.key}
                onClick={() => changeTab(t.key)}
                className={cn(
                  "flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors",
                  tab === t.key ? "bg-primary text-white" : "text-gray-500 hover:text-gray-700"
                )}
              >
                <t.icon size={14} /> {t.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 mb-4">
            <div className="flex-1 min-w-[180px] flex items-center gap-2 bg-white border border-gray-200 rounded-xl px-3 py-2">
              <Search size={14} className="text-gray-400 flex-shrink-0" />
              <input
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                placeholder="Rechercher un fichier ou un dossier..."
                className="bg-transparent text-sm outline-none w-full text-gray-600 placeholder-gray-400"
              />
            </div>
            <select value={fileType} onChange={(e) => { setFileType(e.target.value); setPage(1); }} className="border border-gray-200 rounded-xl px-3 py-2 text-sm bg-white">
              <option value="">Type : Tous</option>
              <option value="PDF">PDF</option>
              <option value="DOCX">DOCX</option>
              <option value="XLSX">XLSX</option>
              <option value="JPG">Image</option>
            </select>
            <select value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }} className="border border-gray-200 rounded-xl px-3 py-2 text-sm bg-white">
              <option value="recent">Tri : Plus récents</option>
              <option value="name">Tri : Nom A-Z</option>
              <option value="size">Tri : Taille</option>
            </select>
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            {isLoading ? (
              <div className="p-10 text-center text-sm text-gray-400">Chargement…</div>
            ) : isError ? (
              <div className="p-10 text-center">
                <p className="text-sm text-gray-500 mb-3">Impossible de charger les documents.</p>
                <button onClick={() => refetch()} className="text-sm font-semibold text-primary hover:underline">Réessayer</button>
              </div>
            ) : documents.length === 0 ? (
              <div className="p-10 text-center">
                <Folder size={28} className="text-gray-200 mx-auto mb-2" />
                <p className="text-sm text-gray-400">Aucun document pour ce filtre.</p>
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-gray-400 border-b border-gray-50">
                    <th className="px-4 py-3 font-semibold w-10"><input type="checkbox" className="rounded border-gray-300" aria-label="Tout sélectionner" /></th>
                    <th className="px-4 py-3 font-semibold">Nom</th>
                    <th className="px-4 py-3 font-semibold">Type</th>
                    <th className="px-4 py-3 font-semibold">Projet / Catégorie</th>
                    <th className="px-4 py-3 font-semibold">Modifié le</th>
                    <th className="px-4 py-3 font-semibold">Taille</th>
                    <th className="px-4 py-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {documents.map((doc) => {
                    const meta = TYPE_META[doc.fileType] ?? { icon: FileIcon, bg: "bg-gray-50", cls: "text-gray-400" };
                    const Icon = meta.icon;
                    const isOwner = doc.owner?.id === currentProfileId;
                    const categoryLabel = doc.project?.name ?? doc.event?.title ?? doc.folder?.name ?? "—";
                    return (
                      <tr key={doc.id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50/60">
                        <td className="px-4 py-3"><input type="checkbox" className="rounded border-gray-300" aria-label={`Sélectionner ${doc.name}`} /></td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            <div className={cn("w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0", meta.bg)}>
                              <Icon size={16} className={meta.cls} />
                            </div>
                            <span className="font-medium text-gray-700">{doc.name}</span>
                            {doc.isFavorite && <Star size={13} className="fill-amber-400 text-amber-400 flex-shrink-0" />}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-xs font-semibold px-2 py-1 rounded-full bg-gray-100 text-gray-600">{doc.fileType}</span>
                        </td>
                        <td className="px-4 py-3 text-gray-500">{categoryLabel}</td>
                        <td className="px-4 py-3 text-gray-500 whitespace-nowrap">
                          {formatDistanceToNow(new Date(doc.updatedAt), { addSuffix: true, locale: fr })}
                        </td>
                        <td className="px-4 py-3 text-gray-500">{formatBytes(doc.sizeBytes)}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => isOwner ? setShareDocId(doc.id) : toast({ title: "Partage", description: "Seul le propriétaire peut partager ce document." })}
                              aria-label="Partager"
                              className="p-1.5 rounded-lg text-gray-400 hover:text-primary hover:bg-gray-100"
                            >
                              <Share2 size={15} />
                            </button>
                            <div className="relative">
                              <button
                                onClick={() => setOpenMenuId(openMenuId === doc.id ? null : doc.id)}
                                aria-label="Actions"
                                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100"
                              >
                                <MoreVertical size={15} />
                              </button>
                              {openMenuId === doc.id && (
                                <div className="absolute right-0 top-8 z-10 bg-white border border-gray-100 shadow-lg rounded-xl py-1 w-48 text-sm">
                                  <button onClick={() => { toggleFavorite(doc); setOpenMenuId(null); }} className="w-full flex items-center gap-2 text-left px-3 py-1.5 hover:bg-gray-50 text-gray-700">
                                    <Star size={13} /> {doc.isFavorite ? "Retirer des favoris" : "Ajouter aux favoris"}
                                  </button>
                                  {doc.url && (
                                    <a href={doc.url} download target="_blank" rel="noreferrer" className="w-full flex items-center gap-2 text-left px-3 py-1.5 hover:bg-gray-50 text-gray-700">
                                      <FolderInput size={13} /> Télécharger
                                    </a>
                                  )}
                                  {isOwner && (
                                    <button onClick={() => { deleteDocument(doc.id); setOpenMenuId(null); }} className="w-full flex items-center gap-2 text-left px-3 py-1.5 hover:bg-gray-50 text-red-500">
                                      <Trash2 size={13} /> Supprimer
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}

            {data && data.total > 0 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-gray-50 text-sm text-gray-500">
                <span>{(page - 1) * pageSize + 1} – {Math.min(page * pageSize, data.total)} sur {data.total} documents</span>
                <div className="flex items-center gap-1">
                  <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1} className="p-1.5 rounded-lg border border-gray-200 disabled:opacity-30" aria-label="Page précédente">
                    <ChevronLeft size={14} />
                  </button>
                  {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map((p) => (
                    <button key={p} onClick={() => setPage(p)} className={cn("w-7 h-7 rounded-lg text-xs font-semibold", p === page ? "bg-primary text-white" : "hover:bg-gray-100 text-gray-600")}>
                      {p}
                    </button>
                  ))}
                  {totalPages > 5 && <span className="px-1 text-gray-300">…</span>}
                  <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page >= totalPages} className="p-1.5 rounded-lg border border-gray-200 disabled:opacity-30" aria-label="Page suivante">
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
            <h3 className="text-sm font-bold text-gray-800 mb-3 flex items-center gap-2"><Database size={15} /> Stockage</h3>
            <p className="text-sm text-gray-600 mb-2">{formatBytes(storageUsedBytes)} utilisés sur {formatBytes(storageQuotaBytes)}</p>
            <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden mb-1">
              <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${usagePercent}%` }} />
            </div>
            <p className="text-xs text-gray-400 text-right">{usagePercent} %</p>
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <h3 className="text-sm font-bold text-gray-800 mb-3 flex items-center gap-2"><Zap size={15} className="text-amber-500" /> Accès rapides</h3>
            <div className="space-y-2.5 text-sm">
              <button onClick={() => fileInputRef.current?.click()} className="flex items-center gap-2 text-gray-600 hover:text-primary w-full text-left">
                <Upload size={15} /> Téléverser un fichier
              </button>
              <button onClick={() => setNewFolderOpen(true)} className="flex items-center gap-2 text-gray-600 hover:text-primary w-full text-left">
                <FolderPlus size={15} /> Créer un dossier
              </button>
              <button onClick={() => changeTab("partages")} className="flex items-center gap-2 text-gray-600 hover:text-primary w-full text-left">
                <Users2 size={15} /> Gérer les partages
              </button>
              <button onClick={() => changeTab("favoris")} className="flex items-center gap-2 text-gray-600 hover:text-primary w-full text-left">
                <Star size={15} /> Ajouter aux favoris
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <h3 className="text-sm font-bold text-gray-800 mb-3 flex items-center gap-2"><Clock size={15} /> Activité récente</h3>
            {documents.length === 0 ? (
              <p className="text-xs text-gray-400">Aucune activité récente.</p>
            ) : (
              <div className="space-y-3">
                {documents.slice(0, 3).map((doc) => (
                  <div key={doc.id} className="flex items-start gap-2.5">
                    <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Upload size={13} className="text-primary" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-gray-700">Document ajouté</p>
                      <p className="text-xs text-gray-500 truncate">{doc.name}</p>
                      <p className="text-[10px] text-gray-400">{formatDistanceToNow(new Date(doc.createdAt), { addSuffix: true, locale: fr })}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {newFolderOpen && <NewFolderModal onClose={() => setNewFolderOpen(false)} onCreate={createFolder} />}
      {shareDocId && (
        <ShareModal
          documentId={shareDocId}
          onClose={() => setShareDocId(null)}
          onShared={() => { setShareDocId(null); invalidate(); }}
        />
      )}
    </div>
  );
}

function StatCard({ icon: Icon, iconBg, iconCls, value, label }: {
  icon: React.ElementType; iconBg: string; iconCls: string; value: string; label: string;
}) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex items-center gap-3">
      <div className={cn("w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0", iconBg)}>
        <Icon size={20} className={iconCls} />
      </div>
      <div>
        <p className="text-lg font-black text-gray-800 leading-none">{value}</p>
        <p className="text-xs text-gray-500 mt-1">{label}</p>
      </div>
    </div>
  );
}

function NewFolderModal({ onClose, onCreate }: { onClose: () => void; onCreate: (name: string) => void }) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) { setError("Le nom du dossier est requis"); return; }
    onCreate(name.trim());
  }

  return (
    <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-xl w-full max-w-sm" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-50">
          <h2 className="text-sm font-bold text-gray-800">Nouveau dossier</h2>
          <button type="button" onClick={onClose} aria-label="Fermer" className="text-gray-400 hover:text-gray-600"><X size={18} /></button>
        </div>
        <div className="p-5">
          <label className="block text-xs font-semibold text-gray-500 mb-1">Nom du dossier</label>
          <input value={name} onChange={(e) => setName(e.target.value)} autoFocus className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm" placeholder="Ex: Finances 2026" />
          {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
        </div>
        <div className="px-5 py-4 border-t border-gray-50 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2 text-sm font-semibold text-gray-500 hover:text-gray-700">Annuler</button>
          <button type="submit" className="px-4 py-2 bg-primary text-white text-sm font-semibold rounded-xl hover:bg-primary/90">Créer</button>
        </div>
      </form>
    </div>
  );
}

function ShareModal({ documentId, onClose, onShared }: { documentId: string; onClose: () => void; onShared: () => void }) {
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const { data: contacts = [] } = useQuery<ContactItem[]>({
    queryKey: ["document-share-contacts", search],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      const res = await fetch(`/api/conversations/contacts?${params.toString()}`, { headers: getAuthHeaders() });
      if (!res.ok) throw new Error("Impossible de charger les membres");
      return res.json();
    },
  });

  function toggle(id: string) {
    setSelected((cur) => {
      const next = new Set(cur);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  async function handleShare() {
    if (selected.size === 0) return;
    const res = await fetch(`/api/documents/${documentId}/shares`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...getAuthHeaders() },
      body: JSON.stringify({ profileIds: Array.from(selected) }),
    });
    if (!res.ok) {
      toast({ title: "Erreur", description: "Le partage a échoué.", variant: "destructive" });
      return;
    }
    toast({ title: "Document partagé" });
    onShared();
  }

  return (
    <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm max-h-[70vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-50">
          <h2 className="text-sm font-bold text-gray-800">Partager le document</h2>
          <button onClick={onClose} aria-label="Fermer" className="text-gray-400 hover:text-gray-600"><X size={18} /></button>
        </div>
        <div className="p-3 border-b border-gray-50">
          <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2">
            <Search size={14} className="text-gray-400" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Rechercher un membre..." className="bg-transparent text-sm outline-none w-full" autoFocus />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">
          {contacts.length === 0 ? (
            <p className="text-center text-sm text-gray-400 p-6">Aucun membre trouvé.</p>
          ) : (
            contacts.map((c) => (
              <button key={c.id} onClick={() => toggle(c.id)} className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 text-left">
                <input type="checkbox" checked={selected.has(c.id)} readOnly className="rounded border-gray-300" />
                <span className="text-sm font-medium text-gray-700">{displayName(c)}</span>
              </button>
            ))
          )}
        </div>
        <div className="px-5 py-4 border-t border-gray-50 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2 text-sm font-semibold text-gray-500 hover:text-gray-700">Annuler</button>
          <button type="button" onClick={handleShare} disabled={selected.size === 0} className="px-4 py-2 bg-primary text-white text-sm font-semibold rounded-xl hover:bg-primary/90 disabled:opacity-50">
            Partager
          </button>
        </div>
      </div>
    </div>
  );
}
