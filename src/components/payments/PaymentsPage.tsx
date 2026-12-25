"use client";

import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CreditCard, Wallet, CalendarClock, Hourglass, CheckCircle2, Search,
  Plus, MoreVertical, Eye, FileText, Repeat, Sprout, GraduationCap, Users2, Heart,
  ChevronLeft, ChevronRight, X, HelpCircle, Mail,
} from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import {
  PAYMENT_TYPES, PAYMENT_TYPE_LABELS, PAYMENT_STATUSES, PAYMENT_STATUS_LABELS,
  type PaymentType,
} from "@/lib/payments";

interface PaymentItem {
  id: string;
  label: string;
  type: string;
  amount: number;
  status: string;
  relatedEntityId: string | null;
  relatedEntityType: string | null;
  paidAt: string | null;
  createdAt: string;
}

interface PaymentMethodItem {
  id: string;
  brand: string;
  last4: string;
  expMonth: number;
  expYear: number;
  isDefault: boolean;
}

interface PaymentsResponse {
  payments: PaymentItem[];
  stats: { totalPaid: number; pendingCount: number; validatedCount: number };
  byType: Record<string, number>;
  nextPayment: PaymentItem | null;
}

type TabKey = "tous" | "contributions" | "abonnements" | "factures";

const TABS: { key: TabKey; label: string; icon: React.ElementType }[] = [
  { key: "tous", label: "Mes paiements", icon: FileText },
  { key: "contributions", label: "Contributions", icon: Heart },
  { key: "abonnements", label: "Abonnements", icon: Repeat },
  { key: "factures", label: "Factures", icon: FileText },
];

const TYPE_META: Record<string, { icon: React.ElementType; bg: string; cls: string; badge: string }> = {
  contribution: { icon: Sprout, bg: "bg-green-50", cls: "text-green-600", badge: "bg-green-50 text-green-700" },
  evenement: { icon: GraduationCap, bg: "bg-blue-50", cls: "text-blue-600", badge: "bg-blue-50 text-blue-700" },
  cotisation: { icon: Users2, bg: "bg-purple-50", cls: "text-purple-600", badge: "bg-purple-50 text-purple-700" },
  don: { icon: Heart, bg: "bg-amber-50", cls: "text-amber-600", badge: "bg-amber-50 text-amber-700" },
};

const STATUS_META: Record<string, { label: string; cls: string }> = {
  valide: { label: "Validé", cls: "bg-green-50 text-green-700" },
  en_attente: { label: "En attente", cls: "bg-amber-50 text-amber-700" },
  echoue: { label: "Échoué", cls: "bg-red-50 text-red-700" },
};

const DONUT_COLORS: Record<string, string> = {
  contribution: "#16a34a",
  evenement: "#2563eb",
  cotisation: "#9333ea",
  don: "#d97706",
};

function getAuthHeaders(): Record<string, string> {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function formatAmount(n: number): string {
  return `${n.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
}

function StatCard({ icon: Icon, iconBg, iconCls, value, label, sub }: {
  icon: React.ElementType; iconBg: string; iconCls: string; value: string; label: string; sub?: string;
}) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex items-center gap-3">
      <div className={cn("w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0", iconBg)}>
        <Icon size={20} className={iconCls} />
      </div>
      <div>
        <p className="text-lg font-black text-gray-800 leading-none">{value}</p>
        <p className="text-xs text-gray-500 mt-1">{label}</p>
        {sub && <p className="text-[10px] text-gray-400">{sub}</p>}
      </div>
    </div>
  );
}

function AnnualDonut({ byType, total }: { byType: Record<string, number>; total: number }) {
  if (total === 0) {
    return (
      <div className="w-28 h-28 rounded-full border-[10px] border-gray-100 flex items-center justify-center flex-shrink-0 mx-auto">
        <span className="text-xs text-gray-400">Aucun</span>
      </div>
    );
  }
  let acc = 0;
  const segments = PAYMENT_TYPES.map((t) => {
    const value = byType[t] ?? 0;
    const start = (acc / total) * 100;
    acc += value;
    const end = (acc / total) * 100;
    return `${DONUT_COLORS[t]} ${start.toFixed(1)}% ${end.toFixed(1)}%`;
  }).join(", ");

  return (
    <div className="relative w-28 h-28 flex-shrink-0 mx-auto">
      <div className="w-28 h-28 rounded-full" style={{ background: `conic-gradient(${segments})` }} />
      <div className="absolute inset-3 rounded-full bg-white flex flex-col items-center justify-center">
        <span className="text-sm font-black text-gray-800 leading-none">{formatAmount(total)}</span>
        <span className="text-[10px] text-gray-400 mt-0.5">Total</span>
      </div>
    </div>
  );
}

export default function PaymentsPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [tab, setTab] = useState<TabKey>("tous");
  const [search, setSearch] = useState("");
  const [type, setType] = useState<PaymentType | "">("");
  const [status, setStatus] = useState<string>("");
  const [year, setYear] = useState<string>(String(new Date().getFullYear()));
  const [page, setPage] = useState(1);
  const [payOpen, setPayOpen] = useState(false);
  const [addMethodOpen, setAddMethodOpen] = useState(false);
  const pageSize = 4;

  const { data, isLoading, isError, refetch } = useQuery<PaymentsResponse>({
    queryKey: ["payments", { search, type, status, year }],
    queryFn: async () => {
      const params = new URLSearchParams({ year });
      if (search.trim()) params.set("search", search.trim());
      if (type) params.set("type", type);
      if (status) params.set("status", status);
      const res = await fetch(`/api/payments?${params.toString()}`, { headers: getAuthHeaders() });
      if (!res.ok) throw new Error("Impossible de charger les paiements");
      return res.json();
    },
  });

  const { data: methods = [] } = useQuery<PaymentMethodItem[]>({
    queryKey: ["payment-methods"],
    queryFn: async () => {
      const res = await fetch("/api/payments/methods", { headers: getAuthHeaders() });
      if (!res.ok) throw new Error("Impossible de charger les moyens de paiement");
      return res.json();
    },
  });

  const allPayments = useMemo(() => data?.payments ?? [], [data]);
  const tabFiltered = useMemo(() => {
    if (tab === "contributions") return allPayments.filter((p) => p.type === "contribution");
    if (tab === "abonnements" || tab === "factures") return [];
    return allPayments;
  }, [allPayments, tab]);

  const totalPages = Math.max(1, Math.ceil(tabFiltered.length / pageSize));
  const paged = tabFiltered.slice((page - 1) * pageSize, page * pageSize);

  const stats = data?.stats ?? { totalPaid: 0, pendingCount: 0, validatedCount: 0 };
  const byType = data?.byType ?? {};
  const totalByType = Object.values(byType).reduce((a, b) => a + b, 0);

  function changeTab(t: TabKey) {
    setTab(t);
    setPage(1);
  }

  async function makeDefaultMethod(id: string) {
    const res = await fetch(`/api/payments/methods/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...getAuthHeaders() },
      body: JSON.stringify({ action: "make_default" }),
    });
    if (!res.ok) {
      toast({ title: "Erreur", description: "Action impossible.", variant: "destructive" });
      return;
    }
    queryClient.invalidateQueries({ queryKey: ["payment-methods"] });
  }

  async function removeMethod(id: string) {
    const res = await fetch(`/api/payments/methods/${id}`, { method: "DELETE", headers: getAuthHeaders() });
    if (!res.ok) {
      toast({ title: "Erreur", description: "Suppression impossible.", variant: "destructive" });
      return;
    }
    queryClient.invalidateQueries({ queryKey: ["payment-methods"] });
  }

  return (
    <div className="max-w-[1400px] mx-auto">
      <div className="flex items-start justify-between flex-wrap gap-4 mb-6">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <CreditCard className="text-primary" size={26} />
            <h1 className="text-2xl font-black text-gray-800">Mes paiements</h1>
          </div>
          <p className="text-sm text-gray-500">Gérez vos contributions, abonnements et factures en toute sécurité.</p>
        </div>
        <button
          type="button"
          onClick={() => setPayOpen(true)}
          className="flex items-center gap-2 bg-primary text-white text-sm font-semibold rounded-xl px-4 py-2.5 hover:bg-primary/90 transition-colors"
        >
          <Plus size={16} /> Effectuer un paiement
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard icon={Wallet} iconBg="bg-green-50" iconCls="text-green-600" value={formatAmount(stats.totalPaid)} label="Total payé" sub="Depuis janvier 2025" />
        <StatCard
          icon={CalendarClock}
          iconBg="bg-blue-50"
          iconCls="text-blue-600"
          value={data?.nextPayment ? formatAmount(data.nextPayment.amount) : "—"}
          label="Prochain paiement"
          sub={data?.nextPayment ? `Le ${format(new Date(data.nextPayment.createdAt), "d MMM yyyy", { locale: fr })}` : "Aucun"}
        />
        <StatCard icon={Hourglass} iconBg="bg-amber-50" iconCls="text-amber-600" value={String(stats.pendingCount)} label="Paiement en attente" />
        <StatCard icon={CheckCircle2} iconBg="bg-green-50" iconCls="text-green-600" value={String(stats.validatedCount)} label="Paiements validés" />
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

          {(tab === "abonnements" || tab === "factures") ? (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-10 text-center">
              <Repeat size={28} className="text-gray-200 mx-auto mb-3" />
              <p className="text-sm font-semibold text-gray-600 mb-1">
                {tab === "abonnements" ? "Abonnements" : "Factures"} — bientôt disponible
              </p>
              <p className="text-sm text-gray-400">
                Cette fonctionnalité n&apos;est pas encore disponible. Retrouvez vos paiements dans l&apos;onglet &laquo; Mes paiements &raquo;.
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-3 mb-4">
                <div className="flex-1 min-w-[180px] flex items-center gap-2 bg-white border border-gray-200 rounded-xl px-3 py-2">
                  <Search size={14} className="text-gray-400 flex-shrink-0" />
                  <input
                    value={search}
                    onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                    placeholder="Rechercher un paiement..."
                    className="bg-transparent text-sm outline-none w-full text-gray-600 placeholder-gray-400"
                  />
                </div>
                <select
                  value={type}
                  onChange={(e) => { setType(e.target.value as PaymentType | ""); setPage(1); }}
                  className="border border-gray-200 rounded-xl px-3 py-2 text-sm bg-white"
                >
                  <option value="">Type : Tous</option>
                  {PAYMENT_TYPES.map((t) => (
                    <option key={t} value={t}>{PAYMENT_TYPE_LABELS[t]}</option>
                  ))}
                </select>
                <select
                  value={status}
                  onChange={(e) => { setStatus(e.target.value); setPage(1); }}
                  className="border border-gray-200 rounded-xl px-3 py-2 text-sm bg-white"
                >
                  <option value="">Statut : Tous</option>
                  {PAYMENT_STATUSES.map((s) => (
                    <option key={s} value={s}>{PAYMENT_STATUS_LABELS[s]}</option>
                  ))}
                </select>
                <select
                  value={year}
                  onChange={(e) => { setYear(e.target.value); setPage(1); }}
                  className="border border-gray-200 rounded-xl px-3 py-2 text-sm bg-white"
                >
                  {[0, 1, 2].map((offset) => {
                    const y = new Date().getFullYear() - offset;
                    return <option key={y} value={y}>Période : {y}</option>;
                  })}
                </select>
              </div>

              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                {isLoading ? (
                  <div className="p-10 text-center text-sm text-gray-400">Chargement…</div>
                ) : isError ? (
                  <div className="p-10 text-center">
                    <p className="text-sm text-gray-500 mb-3">Impossible de charger les paiements.</p>
                    <button onClick={() => refetch()} className="text-sm font-semibold text-primary hover:underline">Réessayer</button>
                  </div>
                ) : paged.length === 0 ? (
                  <div className="p-10 text-center">
                    <FileText size={28} className="text-gray-200 mx-auto mb-2" />
                    <p className="text-sm text-gray-400">Aucun paiement pour ce filtre.</p>
                  </div>
                ) : (
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-xs text-gray-400 border-b border-gray-50">
                        <th className="px-4 py-3 font-semibold">Date</th>
                        <th className="px-4 py-3 font-semibold">Libellé</th>
                        <th className="px-4 py-3 font-semibold">Type</th>
                        <th className="px-4 py-3 font-semibold">Montant</th>
                        <th className="px-4 py-3 font-semibold">Statut</th>
                        <th className="px-4 py-3 font-semibold text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paged.map((p) => {
                        const meta = TYPE_META[p.type] ?? TYPE_META.cotisation;
                        const Icon = meta.icon;
                        const st = STATUS_META[p.status] ?? STATUS_META.en_attente;
                        return (
                          <tr key={p.id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50/60">
                            <td className="px-4 py-3 text-gray-500 whitespace-nowrap">
                              {format(new Date(p.createdAt), "d MMM yyyy", { locale: fr })}
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2.5">
                                <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0", meta.bg)}>
                                  <Icon size={14} className={meta.cls} />
                                </div>
                                <span className="font-medium text-gray-700">{p.label}</span>
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <span className={cn("text-xs font-semibold px-2 py-1 rounded-full", meta.badge)}>
                                {PAYMENT_TYPE_LABELS[p.type as PaymentType] ?? p.type}
                              </span>
                            </td>
                            <td className="px-4 py-3 font-semibold text-gray-800">{formatAmount(p.amount)}</td>
                            <td className="px-4 py-3">
                              <span className={cn("inline-flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded-full", st.cls)}>
                                {p.status === "valide" && <CheckCircle2 size={11} />}
                                {p.status === "en_attente" && <Hourglass size={11} />}
                                {st.label}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="flex items-center justify-end gap-1">
                                <button aria-label="Voir le détail" className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100">
                                  <Eye size={15} />
                                </button>
                                <button aria-label="Actions" className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100">
                                  <MoreVertical size={15} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}

                {tabFiltered.length > 0 && (
                  <div className="flex items-center justify-between px-4 py-3 border-t border-gray-50 text-sm text-gray-500">
                    <span>
                      {(page - 1) * pageSize + 1} – {Math.min(page * pageSize, tabFiltered.length)} sur {tabFiltered.length} paiements
                    </span>
                    <div className="flex items-center gap-1">
                      <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1} className="p-1.5 rounded-lg border border-gray-200 disabled:opacity-30" aria-label="Page précédente">
                        <ChevronLeft size={14} />
                      </button>
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                        <button
                          key={p}
                          onClick={() => setPage(p)}
                          className={cn("w-7 h-7 rounded-lg text-xs font-semibold", p === page ? "bg-primary text-white" : "hover:bg-gray-100 text-gray-600")}
                        >
                          {p}
                        </button>
                      ))}
                      <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page >= totalPages} className="p-1.5 rounded-lg border border-gray-200 disabled:opacity-30" aria-label="Page suivante">
                        <ChevronRight size={14} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <h3 className="text-sm font-bold text-gray-800 mb-3 flex items-center gap-2"><CreditCard size={15} /> Moyens de paiement</h3>
            {methods.length === 0 ? (
              <p className="text-xs text-gray-400 mb-3">Aucun moyen de paiement enregistré.</p>
            ) : (
              <div className="space-y-2 mb-3">
                {methods.map((m) => (
                  <div key={m.id} className="flex items-center gap-2.5 border border-gray-100 rounded-xl px-3 py-2.5">
                    <div className="w-8 h-6 rounded bg-gradient-to-br from-orange-400 to-red-500 flex-shrink-0" aria-hidden />
                    <span className="text-sm text-gray-600 flex-1">•••• {m.last4}</span>
                    {m.isDefault ? (
                      <span className="text-[10px] font-bold bg-green-50 text-green-700 px-2 py-0.5 rounded-full">Par défaut</span>
                    ) : (
                      <button onClick={() => makeDefaultMethod(m.id)} className="text-[10px] font-semibold text-primary hover:underline">
                        Par défaut
                      </button>
                    )}
                    <button onClick={() => removeMethod(m.id)} aria-label="Supprimer" className="p-1 text-gray-300 hover:text-red-500">
                      <X size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <button
              type="button"
              onClick={() => setAddMethodOpen(true)}
              className="w-full flex items-center justify-center gap-2 border border-gray-200 text-gray-600 text-sm font-semibold rounded-xl py-2.5 hover:bg-gray-50 transition-colors"
            >
              <Plus size={14} /> Ajouter un moyen de paiement
            </button>
          </div>

          {data?.nextPayment && (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
              <h3 className="text-sm font-bold text-gray-800 mb-3 flex items-center gap-2"><CalendarClock size={15} /> Prochain paiement</h3>
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <Users2 size={16} className="text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-800">{data.nextPayment.label}</p>
                  <p className="text-sm font-bold text-gray-700 mt-0.5">{formatAmount(data.nextPayment.amount)}</p>
                  <p className="text-xs text-gray-400 mt-1 flex items-center gap-1">
                    <CalendarClock size={11} /> Échéance : {format(new Date(data.nextPayment.createdAt), "d MMM yyyy", { locale: fr })}
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <h3 className="text-sm font-bold text-gray-800 mb-3">Résumé annuel ({year})</h3>
            <AnnualDonut byType={byType} total={totalByType} />
            <div className="space-y-1.5 text-sm mt-4">
              {PAYMENT_TYPES.map((t) => (
                <div key={t} className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-gray-500">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: DONUT_COLORS[t] }} /> {PAYMENT_TYPE_LABELS[t]}
                  </span>
                  <span className="font-bold text-gray-800">{formatAmount(byType[t] ?? 0)}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <h3 className="text-sm font-bold text-gray-800 mb-2 flex items-center gap-2"><HelpCircle size={15} /> Besoin d&apos;aide ?</h3>
            <p className="text-xs text-gray-500 mb-3">Une question sur un paiement, une facture ou un remboursement ?</p>
            <button
              type="button"
              onClick={() => toast({ title: "Support", description: "Votre demande a été transmise à notre équipe." })}
              className="w-full flex items-center justify-center gap-2 border border-gray-200 text-gray-600 text-sm font-semibold rounded-xl py-2.5 hover:bg-gray-50 transition-colors"
            >
              <Mail size={14} /> Contacter le support
            </button>
          </div>
        </div>
      </div>

      {payOpen && (
        <NewPaymentModal
          methods={methods}
          onClose={() => setPayOpen(false)}
          onCreated={() => {
            setPayOpen(false);
            queryClient.invalidateQueries({ queryKey: ["payments"] });
          }}
        />
      )}
      {addMethodOpen && (
        <AddMethodModal
          onClose={() => setAddMethodOpen(false)}
          onCreated={() => {
            setAddMethodOpen(false);
            queryClient.invalidateQueries({ queryKey: ["payment-methods"] });
          }}
        />
      )}
    </div>
  );
}

function NewPaymentModal({ methods, onClose, onCreated }: {
  methods: PaymentMethodItem[]; onClose: () => void; onCreated: () => void;
}) {
  const { toast } = useToast();
  const [label, setLabel] = useState("");
  const [type, setType] = useState<PaymentType>("cotisation");
  const [amount, setAmount] = useState("");
  const [methodId, setMethodId] = useState(methods.find((m) => m.isDefault)?.id ?? methods[0]?.id ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!label.trim()) nextErrors.label = "Le libellé est requis";
    const amountNum = Number(amount);
    if (!amount || Number.isNaN(amountNum) || amountNum <= 0) nextErrors.amount = "Montant invalide";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    const res = await fetch("/api/payments", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...getAuthHeaders() },
      body: JSON.stringify({ label: label.trim(), type, amount: amountNum, paymentMethodId: methodId || null }),
    });
    setSubmitting(false);
    if (!res.ok) {
      toast({ title: "Erreur", description: "Le paiement n'a pas pu être enregistré.", variant: "destructive" });
      return;
    }
    toast({ title: "Paiement enregistré" });
    onCreated();
  }

  return (
    <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-xl w-full max-w-sm" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-50">
          <h2 className="text-sm font-bold text-gray-800">Effectuer un paiement</h2>
          <button type="button" onClick={onClose} aria-label="Fermer" className="text-gray-400 hover:text-gray-600"><X size={18} /></button>
        </div>
        <div className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Libellé</label>
            <input value={label} onChange={(e) => setLabel(e.target.value)} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm" placeholder="Ex: Cotisation annuelle 2A" />
            {errors.label && <p className="text-xs text-red-500 mt-1">{errors.label}</p>}
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Type</label>
            <select value={type} onChange={(e) => setType(e.target.value as PaymentType)} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm bg-white">
              {PAYMENT_TYPES.map((t) => <option key={t} value={t}>{PAYMENT_TYPE_LABELS[t]}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Montant (€)</label>
            <input value={amount} onChange={(e) => setAmount(e.target.value)} type="number" min="0" step="0.01" className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm" placeholder="0.00" />
            {errors.amount && <p className="text-xs text-red-500 mt-1">{errors.amount}</p>}
          </div>
          {methods.length > 0 && (
            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-1">Moyen de paiement</label>
              <select value={methodId} onChange={(e) => setMethodId(e.target.value)} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm bg-white">
                {methods.map((m) => <option key={m.id} value={m.id}>•••• {m.last4}</option>)}
              </select>
            </div>
          )}
        </div>
        <div className="px-5 py-4 border-t border-gray-50 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2 text-sm font-semibold text-gray-500 hover:text-gray-700">Annuler</button>
          <button type="submit" disabled={submitting} className="px-4 py-2 bg-primary text-white text-sm font-semibold rounded-xl hover:bg-primary/90 disabled:opacity-50">
            {submitting ? "Envoi..." : "Confirmer"}
          </button>
        </div>
      </form>
    </div>
  );
}

function AddMethodModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const { toast } = useToast();
  const [brand, setBrand] = useState<"visa" | "mastercard">("visa");
  const [last4, setLast4] = useState("");
  const [expMonth, setExpMonth] = useState("");
  const [expYear, setExpYear] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!/^\d{4}$/.test(last4)) nextErrors.last4 = "4 chiffres requis";
    const month = Number(expMonth);
    if (!month || month < 1 || month > 12) nextErrors.expMonth = "Mois invalide";
    const year = Number(expYear);
    if (!year || year < new Date().getFullYear()) nextErrors.expYear = "Année invalide";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    const res = await fetch("/api/payments/methods", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...getAuthHeaders() },
      body: JSON.stringify({ brand, last4, expMonth: month, expYear: year }),
    });
    setSubmitting(false);
    if (!res.ok) {
      toast({ title: "Erreur", description: "Impossible d'ajouter ce moyen de paiement.", variant: "destructive" });
      return;
    }
    toast({ title: "Moyen de paiement ajouté" });
    onCreated();
  }

  return (
    <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-xl w-full max-w-sm" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-50">
          <h2 className="text-sm font-bold text-gray-800">Ajouter un moyen de paiement</h2>
          <button type="button" onClick={onClose} aria-label="Fermer" className="text-gray-400 hover:text-gray-600"><X size={18} /></button>
        </div>
        <div className="p-5 space-y-4">
          <p className="text-xs text-gray-400">
            Par sécurité, seuls la marque, les 4 derniers chiffres et la date d&apos;expiration de votre carte sont conservés.
          </p>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Marque</label>
            <select value={brand} onChange={(e) => setBrand(e.target.value as "visa" | "mastercard")} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm bg-white">
              <option value="visa">Visa</option>
              <option value="mastercard">Mastercard</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">4 derniers chiffres</label>
            <input value={last4} onChange={(e) => setLast4(e.target.value.replace(/\D/g, "").slice(0, 4))} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm" placeholder="4826" />
            {errors.last4 && <p className="text-xs text-red-500 mt-1">{errors.last4}</p>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-1">Mois d&apos;expiration</label>
              <input value={expMonth} onChange={(e) => setExpMonth(e.target.value.replace(/\D/g, "").slice(0, 2))} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm" placeholder="12" />
              {errors.expMonth && <p className="text-xs text-red-500 mt-1">{errors.expMonth}</p>}
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-1">Année d&apos;expiration</label>
              <input value={expYear} onChange={(e) => setExpYear(e.target.value.replace(/\D/g, "").slice(0, 4))} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm" placeholder="2028" />
              {errors.expYear && <p className="text-xs text-red-500 mt-1">{errors.expYear}</p>}
            </div>
          </div>
        </div>
        <div className="px-5 py-4 border-t border-gray-50 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2 text-sm font-semibold text-gray-500 hover:text-gray-700">Annuler</button>
          <button type="submit" disabled={submitting} className="px-4 py-2 bg-primary text-white text-sm font-semibold rounded-xl hover:bg-primary/90 disabled:opacity-50">
            {submitting ? "Ajout..." : "Ajouter"}
          </button>
        </div>
      </form>
    </div>
  );
}
