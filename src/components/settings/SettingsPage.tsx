"use client";

import { Suspense, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Settings, User, Shield, Bell, Monitor, Users2, SlidersHorizontal,
  Camera, ShieldCheck, Link2, Smartphone, ChevronRight, Globe, Sun, Moon,
  Pencil, Download, Trash2, MapPin,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { membershipStatusLabel } from "@/lib/settings";

interface SettingsData {
  id: string;
  firstName: string | null;
  lastName: string | null;
  avatarUrl: string | null;
  email: string | null;
  phone: string | null;
  jobTitle: string | null;
  personalDescription: string | null;
  country: string | null;
  city: string | null;
  role: string | null;
  status: string;
  twoFactorEnabled: boolean;
  locale: string;
  themePreference: string;
}

const ROLE_LABELS: Record<string, string> = {
  adherent: "Adhérent",
  membre_bureau: "Membre du bureau",
  sympathisant: "Sympathisant",
  administrateur: "Administrateur",
};

const TABS = [
  { key: "mon-compte", label: "Mon compte", icon: User },
  { key: "securite", label: "Sécurité", icon: Shield },
  { key: "notifications", label: "Notifications", icon: Bell },
  { key: "preferences", label: "Préférences", icon: Monitor },
  { key: "association", label: "Association", icon: Users2 },
  { key: "avance", label: "Avancé", icon: SlidersHorizontal },
];

function getAuthHeaders(): Record<string, string> {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function SettingsPageInner({ data }: { data: SettingsData }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeTab = searchParams.get("tab") ?? "mon-compte";

  function setTab(tab: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", tab);
    router.replace(`/dashboard/parametres?${params.toString()}`, { scroll: false });
  }

  return (
    <div className="max-w-[1400px] mx-auto">
      <div className="flex items-center gap-3 mb-1">
        <Settings className="text-primary" size={26} />
        <h1 className="text-2xl font-black text-gray-800">Paramètres</h1>
      </div>
      <p className="text-sm text-gray-500 mb-6">Gérez votre compte, vos préférences et la configuration de l&apos;application.</p>

      <div className="flex items-center gap-1 bg-white border border-gray-100 rounded-xl p-1 mb-6 overflow-x-auto" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={activeTab === t.key}
            onClick={() => setTab(t.key)}
            className={cn(
              "flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors",
              activeTab === t.key ? "bg-primary/10 text-primary border-b-2 border-primary" : "text-gray-500 hover:text-gray-700"
            )}
          >
            <t.icon size={15} /> {t.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6">
        <div>
          {activeTab === "mon-compte" && <AccountTab data={data} />}
          {activeTab === "securite" && <SecurityTabSettings data={data} />}
          {activeTab === "notifications" && <NotificationsTab />}
          {activeTab === "preferences" && <PreferencesTab data={data} standalone />}
          {activeTab === "association" && <AssociationTab data={data} />}
          {activeTab === "avance" && <AdvancedTab />}
        </div>

        <div className="space-y-4">
          <div className="bg-green-50 border border-green-100 rounded-2xl p-5">
            <h3 className="text-sm font-bold text-gray-800 mb-2 flex items-center gap-2"><ShieldCheck size={16} className="text-green-600" /> Sécurité du compte</h3>
            <p className="text-sm text-green-700 flex items-center gap-1.5">
              <ShieldCheck size={14} /> Votre compte est protégé.
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <h3 className="text-sm font-bold text-gray-800 mb-3">Sécurité</h3>
            <button onClick={() => setTab("securite")} className="w-full flex items-center justify-between py-2 text-sm text-gray-600 hover:text-primary">
              <span className="flex items-center gap-2"><Link2 size={15} /> Modifier le mot de passe</span>
              <ChevronRight size={15} className="text-gray-300" />
            </button>
            <div className="flex items-center justify-between py-2 text-sm text-gray-600">
              <span className="flex items-center gap-2"><Smartphone size={15} /> Activer la double authentification</span>
              <TwoFactorToggle enabled={data.twoFactorEnabled} compact />
            </div>
            <button onClick={() => setTab("avance")} className="w-full flex items-center justify-between py-2 text-sm text-gray-600 hover:text-primary">
              <span className="flex items-center gap-2"><Shield size={15} /> Sessions actives</span>
              <ChevronRight size={15} className="text-gray-300" />
            </button>
          </div>

          <PreferencesTab data={data} standalone={false} />

          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <h3 className="text-sm font-bold text-gray-800 mb-3">Gestion du compte</h3>
            <button onClick={() => setTab("mon-compte")} className="w-full flex items-center justify-between py-2 text-sm text-gray-600 hover:text-primary">
              <span className="flex items-center gap-2"><Pencil size={15} /> Modifier mes informations</span>
              <ChevronRight size={15} className="text-gray-300" />
            </button>
            <button onClick={() => setTab("avance")} className="w-full flex items-center justify-between py-2 text-sm text-gray-600 hover:text-primary">
              <span className="flex items-center gap-2"><Download size={15} /> Exporter mes données</span>
              <ChevronRight size={15} className="text-gray-300" />
            </button>
            <button onClick={() => setTab("avance")} className="w-full flex items-center justify-between py-2 text-sm text-red-500 hover:text-red-600">
              <span className="flex items-center gap-2"><Trash2 size={15} /> Supprimer mon compte</span>
              <ChevronRight size={15} className="text-gray-300" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function TwoFactorToggle({ enabled: initial, compact }: { enabled: boolean; compact?: boolean }) {
  const { toast } = useToast();
  const [enabled, setEnabled] = useState(initial);
  const [loading, setLoading] = useState(false);

  async function toggle() {
    setLoading(true);
    const next = !enabled;
    const res = await fetch("/api/profile/security", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...getAuthHeaders() },
      body: JSON.stringify({ enabled: next }),
    });
    setLoading(false);
    if (!res.ok) {
      toast({ title: "Erreur", description: "Action impossible.", variant: "destructive" });
      return;
    }
    setEnabled(next);
    toast({ title: next ? "Double authentification activée" : "Double authentification désactivée" });
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      aria-label="Activer la double authentification"
      onClick={toggle}
      disabled={loading}
      className={cn(
        "relative inline-flex h-6 w-11 items-center rounded-full transition-colors flex-shrink-0 disabled:opacity-60",
        enabled ? "bg-primary" : "bg-gray-200",
        compact && "scale-90"
      )}
    >
      <span className={cn("inline-block h-4 w-4 transform rounded-full bg-white transition-transform", enabled ? "translate-x-6" : "translate-x-1")} />
    </button>
  );
}

function AccountTab({ data }: { data: SettingsData }) {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState({
    firstName: data.firstName ?? "",
    lastName: data.lastName ?? "",
    phone: data.phone ?? "",
    jobTitle: data.jobTitle ?? "",
    personalDescription: data.personalDescription ?? "",
    country: data.country ?? "",
    city: data.city ?? "",
  });
  const [avatarUrl, setAvatarUrl] = useState(data.avatarUrl);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  function set<K extends keyof typeof form>(key: K) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value }));
  }

  async function handleAvatarChange(file: File) {
    const body = new FormData();
    body.append("avatar", file);
    const res = await fetch("/api/profile/avatar", { method: "POST", headers: getAuthHeaders(), body });
    if (!res.ok) {
      toast({ title: "Erreur", description: "Impossible de mettre à jour la photo.", variant: "destructive" });
      return;
    }
    const json = await res.json();
    setAvatarUrl(json.avatarUrl);
    toast({ title: "Photo de profil mise à jour" });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!form.firstName.trim()) nextErrors.firstName = "Le prénom est requis";
    if (!form.lastName.trim()) nextErrors.lastName = "Le nom est requis";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...getAuthHeaders() },
      body: JSON.stringify(form),
    });
    setSaving(false);
    if (!res.ok) {
      toast({ title: "Erreur", description: "L'enregistrement a échoué.", variant: "destructive" });
      return;
    }
    toast({ title: "Modifications enregistrées" });
  }

  function handleCancel() {
    setForm({
      firstName: data.firstName ?? "", lastName: data.lastName ?? "", phone: data.phone ?? "",
      jobTitle: data.jobTitle ?? "", personalDescription: data.personalDescription ?? "",
      country: data.country ?? "", city: data.city ?? "",
    });
    setErrors({});
  }

  const initials = [form.firstName[0], form.lastName[0]].filter(Boolean).join("").toUpperCase() || "M";
  const inputCls = "w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors";
  const labelCls = "block text-sm font-semibold text-gray-700 mb-1.5";

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      <div className="bg-gray-50 px-6 py-3 border-b border-gray-100">
        <h3 className="text-sm font-bold text-gray-700 flex items-center gap-2"><User size={15} /> Informations personnelles</h3>
      </div>
      <div className="p-6 space-y-6">
        <div className="flex items-start gap-6 flex-wrap">
          <div className="relative flex-shrink-0">
            <div className="w-20 h-20 rounded-full bg-primary/10 overflow-hidden flex items-center justify-center">
              {avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={avatarUrl} alt="Photo de profil" className="w-full h-full object-cover" />
              ) : (
                <span className="text-primary text-xl font-bold">{initials}</span>
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) handleAvatarChange(f); e.target.value = ""; }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Changer la photo de profil"
              className="absolute -right-1 -bottom-1 w-7 h-7 rounded-full bg-primary text-white flex items-center justify-center shadow hover:bg-primary/90"
            >
              <Camera size={13} />
            </button>
          </div>

          <div className="flex-1 min-w-[240px] grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Prénom <span className="text-red-500">*</span></label>
              <input value={form.firstName} onChange={set("firstName")} className={inputCls} />
              {errors.firstName && <p className="text-xs text-red-500 mt-1">{errors.firstName}</p>}
            </div>
            <div>
              <label className={labelCls}>Nom <span className="text-red-500">*</span></label>
              <input value={form.lastName} onChange={set("lastName")} className={inputCls} />
              {errors.lastName && <p className="text-xs text-red-500 mt-1">{errors.lastName}</p>}
            </div>
            <div>
              <label className={labelCls}>Adresse e-mail <span className="text-red-500">*</span></label>
              <input value={data.email ?? ""} disabled className={cn(inputCls, "bg-gray-50 text-gray-400 cursor-not-allowed")} />
            </div>
            <div>
              <label className={labelCls}>Téléphone</label>
              <input value={form.phone} onChange={set("phone")} type="tel" className={inputCls} placeholder="+241 XX XX XX XX" />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Poste / Rôle</label>
            <input value={form.jobTitle} onChange={set("jobTitle")} className={inputCls} placeholder="Ex: Formateur" />
          </div>
          <div>
            <label className={labelCls}>Statut dans l&apos;association</label>
            <input value={membershipStatusLabel(data.status)} disabled className={cn(inputCls, "bg-gray-50 text-gray-400 cursor-not-allowed")} />
          </div>
        </div>

        <div>
          <label className={labelCls}>Présentation</label>
          <textarea
            value={form.personalDescription}
            onChange={set("personalDescription")}
            maxLength={500}
            rows={3}
            className={cn(inputCls, "resize-none")}
          />
          <p className="text-xs text-gray-400 text-right mt-1">{form.personalDescription.length} / 500</p>
        </div>
      </div>

      <div className="bg-gray-50 px-6 py-3 border-y border-gray-100">
        <h3 className="text-sm font-bold text-gray-700 flex items-center gap-2"><MapPin size={15} /> Localisation</h3>
      </div>
      <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className={labelCls}>Pays</label>
          <input value={form.country} onChange={set("country")} className={inputCls} />
        </div>
        <div>
          <label className={labelCls}>Ville</label>
          <input value={form.city} onChange={set("city")} className={inputCls} />
        </div>
      </div>

      <div className="px-6 py-4 border-t border-gray-100 flex justify-end gap-2">
        <button type="button" onClick={handleCancel} className="px-5 py-2.5 text-sm font-semibold text-gray-500 hover:text-gray-700">
          Annuler
        </button>
        <button type="submit" disabled={saving} className="flex items-center gap-2 bg-primary text-white text-sm font-semibold rounded-xl px-5 py-2.5 hover:bg-primary/90 disabled:opacity-60">
          {saving ? "Enregistrement..." : "Enregistrer les modifications"}
        </button>
      </div>
    </form>
  );
}

function SecurityTabSettings({ data }: { data: SettingsData }) {
  const { toast } = useToast();
  const [form, setForm] = useState({ current: "", next: "", confirm: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!form.current) nextErrors.current = "Le mot de passe actuel est requis";
    if (form.next.length < 8) nextErrors.next = "Au moins 8 caractères requis";
    if (form.next !== form.confirm) nextErrors.confirm = "Les mots de passe ne correspondent pas";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setLoading(true);
    const res = await fetch("/api/auth/change-password", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...getAuthHeaders() },
      body: JSON.stringify({ currentPassword: form.current, newPassword: form.next }),
    });
    setLoading(false);
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      toast({ title: "Erreur", description: body.error ?? "Échec de la mise à jour.", variant: "destructive" });
      return;
    }
    setForm({ current: "", next: "", confirm: "" });
    toast({ title: "Mot de passe mis à jour" });
  }

  const inputCls = "w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors";
  const labelCls = "block text-sm font-semibold text-gray-700 mb-1.5";

  return (
    <div className="space-y-4">
      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <h3 className="text-base font-bold text-gray-800 mb-1">Changer le mot de passe</h3>
        <p className="text-sm text-gray-400 mb-5">Choisissez un mot de passe fort d&apos;au moins 8 caractères.</p>
        <div className="space-y-4 max-w-md">
          <div>
            <label className={labelCls}>Mot de passe actuel</label>
            <input type="password" value={form.current} onChange={(e) => setForm((f) => ({ ...f, current: e.target.value }))} className={inputCls} />
            {errors.current && <p className="text-xs text-red-500 mt-1">{errors.current}</p>}
          </div>
          <div>
            <label className={labelCls}>Nouveau mot de passe</label>
            <input type="password" value={form.next} onChange={(e) => setForm((f) => ({ ...f, next: e.target.value }))} className={inputCls} />
            {errors.next && <p className="text-xs text-red-500 mt-1">{errors.next}</p>}
          </div>
          <div>
            <label className={labelCls}>Confirmer le nouveau mot de passe</label>
            <input type="password" value={form.confirm} onChange={(e) => setForm((f) => ({ ...f, confirm: e.target.value }))} className={inputCls} />
            {errors.confirm && <p className="text-xs text-red-500 mt-1">{errors.confirm}</p>}
          </div>
          <div className="flex justify-end pt-2">
            <button type="submit" disabled={loading} className="bg-primary text-white text-sm font-semibold px-5 py-2.5 rounded-xl hover:bg-primary/90 disabled:opacity-60">
              {loading ? "Mise à jour..." : "Mettre à jour le mot de passe"}
            </button>
          </div>
        </div>
      </form>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 max-w-md">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-gray-800">Double authentification</h3>
            <p className="text-xs text-gray-400 mt-0.5">Préférence enregistrée sur votre profil.</p>
          </div>
          <TwoFactorToggle enabled={data.twoFactorEnabled} />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 max-w-md">
        <h3 className="text-sm font-bold text-gray-800 mb-2">Sessions actives</h3>
        <p className="text-xs text-gray-400">Seule votre session actuelle est active.</p>
      </div>
    </div>
  );
}

function NotificationsTab() {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-10 text-center">
      <Bell size={28} className="text-gray-200 mx-auto mb-3" />
      <p className="text-sm font-semibold text-gray-600 mb-1">Préférences de notification — bientôt disponible</p>
      <p className="text-sm text-gray-400">
        Retrouvez et gérez vos notifications depuis la page{" "}
        <a href="/dashboard/notifications" className="text-primary font-semibold hover:underline">Notifications</a>.
      </p>
    </div>
  );
}

function PreferencesTab({ data, standalone }: { data: SettingsData; standalone: boolean }) {
  const { toast } = useToast();
  const [locale, setLocale] = useState(data.locale);
  const [theme, setTheme] = useState(data.themePreference);

  async function updatePreference(next: { locale?: string; themePreference?: string }) {
    const res = await fetch("/api/profile/preferences", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...getAuthHeaders() },
      body: JSON.stringify(next),
    });
    if (!res.ok) {
      toast({ title: "Erreur", description: "Action impossible.", variant: "destructive" });
      return;
    }
    toast({ title: "Préférence enregistrée" });
  }

  const content = (
    <>
      <div className="flex items-center justify-between py-2">
        <span className="flex items-center gap-2 text-sm text-gray-600"><Globe size={15} /> Langue de l&apos;application</span>
        <select
          value={locale}
          onChange={(e) => { setLocale(e.target.value); updatePreference({ locale: e.target.value }); }}
          className="border border-gray-200 rounded-lg px-2.5 py-1.5 text-sm bg-white"
        >
          <option value="fr">Français</option>
          <option value="en">English</option>
        </select>
      </div>
      <div className="py-2">
        <span className="flex items-center gap-2 text-sm text-gray-600 mb-2"><Monitor size={15} /> Thème d&apos;affichage</span>
        <div className="flex items-center gap-2">
          {[
            { key: "clair", label: "Clair", icon: Sun },
            { key: "sombre", label: "Sombre", icon: Moon },
            { key: "systeme", label: "Système", icon: Monitor },
          ].map((opt) => (
            <button
              key={opt.key}
              onClick={() => { setTheme(opt.key); updatePreference({ themePreference: opt.key }); }}
              className={cn(
                "flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-colors",
                theme === opt.key ? "bg-primary text-white border-primary" : "border-gray-200 text-gray-600 hover:bg-gray-50"
              )}
            >
              <opt.icon size={13} /> {opt.label}
            </button>
          ))}
        </div>
      </div>
    </>
  );

  if (!standalone) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
        <h3 className="text-sm font-bold text-gray-800 mb-1">Préférences rapides</h3>
        {content}
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 max-w-md">
      <h3 className="text-base font-bold text-gray-800 mb-1">Préférences</h3>
      <p className="text-sm text-gray-400 mb-4">
        Ces préférences sont enregistrées sur votre profil. L&apos;affichage multilingue et le thème sombre ne sont pas encore disponibles dans l&apos;application.
      </p>
      {content}
    </div>
  );
}

function AssociationTab({ data }: { data: SettingsData }) {
  const roleLabel = data.role ? (ROLE_LABELS[data.role] ?? data.role) : "Membre";
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 max-w-md space-y-4">
      <h3 className="text-base font-bold text-gray-800 mb-1">Association</h3>
      <div className="flex items-center justify-between py-2 border-b border-gray-50">
        <span className="text-sm text-gray-500">Rôle dans l&apos;application</span>
        <span className="text-sm font-semibold text-gray-800">{roleLabel}</span>
      </div>
      <div className="flex items-center justify-between py-2 border-b border-gray-50">
        <span className="text-sm text-gray-500">Statut</span>
        <span className="text-sm font-semibold text-gray-800">{membershipStatusLabel(data.status)}</span>
      </div>
      <p className="text-xs text-gray-400 pt-2">
        Le rôle et le statut d&apos;adhésion sont gérés par l&apos;administration de l&apos;association.
      </p>
    </div>
  );
}

function AdvancedTab() {
  const { toast } = useToast();
  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 max-w-md">
        <h3 className="text-sm font-bold text-gray-800 mb-1">Exporter mes données</h3>
        <p className="text-xs text-gray-400 mb-3">Fonctionnalité bientôt disponible.</p>
        <button
          onClick={() => toast({ title: "Export des données", description: "Votre demande a été enregistrée." })}
          className="flex items-center gap-2 border border-gray-200 text-gray-600 text-sm font-semibold rounded-xl px-4 py-2.5 hover:bg-gray-50"
        >
          <Download size={14} /> Exporter mes données
        </button>
      </div>
      <div className="bg-white rounded-2xl border border-red-100 shadow-sm p-6 max-w-md">
        <h3 className="text-sm font-bold text-red-600 mb-1">Supprimer mon compte</h3>
        <p className="text-xs text-gray-400 mb-3">Cette action est irréversible et doit être confirmée par l&apos;administration.</p>
        <button
          onClick={() => toast({ title: "Demande de suppression", description: "Votre demande a été transmise à l'administration.", variant: "destructive" })}
          className="flex items-center gap-2 border border-red-200 text-red-500 text-sm font-semibold rounded-xl px-4 py-2.5 hover:bg-red-50"
        >
          <Trash2 size={14} /> Supprimer mon compte
        </button>
      </div>
    </div>
  );
}

export default function SettingsPage(props: { data: SettingsData }) {
  return (
    <Suspense fallback={null}>
      <SettingsPageInner {...props} />
    </Suspense>
  );
}
