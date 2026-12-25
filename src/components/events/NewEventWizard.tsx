"use client";

import { useState, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Check, ChevronDown, Upload, X, Loader2, ArrowRight, ArrowLeft,
  CalendarDays, Lightbulb, Info, Plus, Trash2, ImageOff,
  MapPin, Video, Users, Globe, Lock, Settings2, ListChecks, Eye,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { eventApi, type EventScheduleInput } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

// ─── Constants ────────────────────────────────────────────────────────────────

const STEP_META = [
  { id: 1, label: "Informations" },
  { id: 2, label: "Programme" },
  { id: 3, label: "Inscription" },
  { id: 4, label: "Confirmation" },
];

const CATEGORIES = [
  "Éducation", "Environnement", "Social", "Santé",
  "Innovation", "Jeunesse", "Institutionnel", "Autre",
];

const FORMAT_OPTIONS = [
  { value: "presentiel" as const, label: "Événement présentiel", help: "Sur un lieu physique", icon: CalendarDays },
  { value: "virtuel" as const, label: "Événement en ligne", help: "Par visioconférence", icon: Video },
  { value: "hybride" as const, label: "Événement hybride", help: "Présentiel et en ligne", icon: Users },
];

const VISIBILITY_OPTIONS = [
  { value: "public" as const, label: "Public", help: "Visible par tous (site et application)", icon: Globe },
  { value: "membres" as const, label: "Membres uniquement", help: "Réservé aux membres validés", icon: Users },
  { value: "prive" as const, label: "Privé", help: "Sur invitation seulement", icon: Lock },
];

// ─── Types ────────────────────────────────────────────────────────────────────

interface Step1 {
  title: string; category: string; description: string;
  format: "presentiel" | "virtuel" | "hybride";
  startDate: string; startTime: string; endDate: string; endTime: string;
  multiDay: boolean; location: string;
  coverFile: File | null; coverPreview: string | null;
}

interface Step2 {
  schedule: EventScheduleInput[];
}

interface Step3 {
  visibility: "public" | "membres" | "prive";
  allowRegistrations: boolean;
  capacity: string;
  notifyMembers: boolean;
  isPublished: boolean;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

const reqStar = <span className="text-red-500 ml-0.5">*</span>;
const labelCls = "block text-sm font-semibold text-gray-700 mb-1.5";
const inputBase = "w-full h-11 px-4 rounded-xl border border-gray-200 text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors bg-white";
const textareaBase = "w-full px-4 py-3 rounded-xl border border-gray-200 text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors resize-none";
const selectBase = "w-full h-11 pl-4 pr-10 rounded-xl border border-gray-200 text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors bg-white appearance-none";

function FieldError({ msg }: { msg?: string }) {
  if (!msg) return null;
  return <p role="alert" className="text-xs text-red-500 mt-1">{msg}</p>;
}

function toIsoDateTime(date: string, time: string): string | null {
  if (!date || !time) return null;
  const d = new Date(`${date}T${time}:00`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function googleMapsSearchUrl(query: string) {
  const q = query.trim() || "France";
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}

// ─── Main wizard ────────────────────────────────────────────────────────────

export default function NewEventWizard() {
  const router = useRouter();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [s1, setS1] = useState<Step1>({
    title: "", category: "", description: "", format: "presentiel",
    startDate: "", startTime: "", endDate: "", endTime: "",
    multiDay: false, location: "", coverFile: null, coverPreview: null,
  });
  const [s2, setS2] = useState<Step2>({ schedule: [] });
  const [s3, setS3] = useState<Step3>({
    visibility: "public", allowRegistrations: true, capacity: "",
    notifyMembers: true, isPublished: false,
  });

  const updateS1 = useCallback((patch: Partial<Step1>) => setS1((s) => ({ ...s, ...patch })), []);
  const updateS3 = useCallback((patch: Partial<Step3>) => setS3((s) => ({ ...s, ...patch })), []);

  // ── Validation par étape ──
  function validateStep1(): boolean {
    const next: Record<string, string> = {};
    if (!s1.title.trim()) next.title = "Le titre de l'événement est requis";
    if (!s1.category) next.category = "La catégorie est requise";
    if (!s1.description.trim()) next.description = "La description est requise";
    if (!s1.startDate) next.startDate = "La date de début est requise";
    if (!s1.startTime) next.startTime = "L'heure de début est requise";
    if (!s1.multiDay) {
      if (!s1.endDate) next.endDate = "La date de fin est requise";
      if (!s1.endTime) next.endTime = "L'heure de fin est requise";
    }
    if (!s1.location.trim() && s1.format !== "virtuel") next.location = "Le lieu est requis";

    const startIso = toIsoDateTime(s1.startDate, s1.startTime);
    const endIso = s1.multiDay ? toIsoDateTime(s1.endDate || s1.startDate, s1.endTime || s1.startTime) : toIsoDateTime(s1.endDate, s1.endTime);
    if (startIso && endIso && new Date(endIso) < new Date(startIso)) {
      next.endDate = "La date de fin doit être postérieure à la date de début";
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function validateStep3(): boolean {
    const next: Record<string, string> = {};
    if (s3.allowRegistrations && s3.capacity) {
      const n = Number(s3.capacity);
      if (!Number.isInteger(n) || n <= 0) next.capacity = "La capacité doit être un nombre entier positif";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function goNext() {
    if (step === 1 && !validateStep1()) return;
    if (step === 3 && !validateStep3()) return;
    setErrors({});
    setStep((s) => Math.min(4, s + 1));
  }
  function goPrev() {
    setErrors({});
    setStep((s) => Math.max(1, s - 1));
  }

  // ── Programme (étape 2) ──
  function addScheduleItem() {
    setS2((s) => ({ schedule: [...s.schedule, { startTime: "", endTime: "", title: "" }] }));
  }
  function updateScheduleItem(index: number, patch: Partial<EventScheduleInput>) {
    setS2((s) => ({ schedule: s.schedule.map((it, i) => (i === index ? { ...it, ...patch } : it)) }));
  }
  function removeScheduleItem(index: number) {
    setS2((s) => ({ schedule: s.schedule.filter((_, i) => i !== index) }));
  }

  // ── Image ──
  function handleFileSelect(file: File | null) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast({ title: "Type de fichier invalide", description: "Veuillez sélectionner une image.", variant: "destructive" });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast({ title: "Fichier trop volumineux", description: "Taille maximale : 5 Mo.", variant: "destructive" });
      return;
    }
    const preview = URL.createObjectURL(file);
    updateS1({ coverFile: file, coverPreview: preview });
  }

  // ── Soumission finale ──
  async function handleSubmit() {
    if (!validateStep1()) { setStep(1); return; }
    if (!validateStep3()) { setStep(3); return; }

    setSubmitting(true);
    try {
      const startDate = toIsoDateTime(s1.startDate, s1.startTime)!;
      const endDate = s1.multiDay
        ? toIsoDateTime(s1.endDate || s1.startDate, s1.endTime || s1.startTime)
        : toIsoDateTime(s1.endDate, s1.endTime);

      const created = await eventApi.create({
        title: s1.title.trim(),
        description: s1.description.trim(),
        location: s1.location.trim(),
        category: s1.category,
        format: s1.format,
        startDate,
        endDate: endDate ?? startDate,
        capacity: s3.allowRegistrations && s3.capacity ? Number(s3.capacity) : null,
        isFeatured: false,
        visibility: s3.visibility,
        allowRegistrations: s3.allowRegistrations,
        isPublished: s3.isPublished,
        notifyMembers: s3.notifyMembers,
        schedule: s2.schedule.filter((it) => it.title.trim() && it.startTime.trim()),
      });

      if (s1.coverFile) {
        await eventApi.uploadImage(created.id, s1.coverFile);
      }

      toast({ title: "Événement créé avec succès" });
      router.push(`/dashboard/evenements/${created.id}`);
    } catch (err: unknown) {
      toast({
        title: "Erreur lors de la création",
        description: err instanceof Error ? err.message : "Une erreur est survenue.",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex gap-6 items-start max-w-[1400px]">
      {/* ── Main column ── */}
      <div className="flex-1 min-w-0 space-y-5">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
            <CalendarDays size={20} className="text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Créer un événement</h1>
            <p className="text-sm text-gray-500">Planifiez une activité, une rencontre, une formation ou un projet communautaire.</p>
          </div>
        </div>

        {/* Stepper */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-center mb-6">
            {STEP_META.map((s, i) => (
              <div key={s.id} className="flex items-center flex-1 last:flex-none">
                <div className="flex flex-col items-center gap-1.5">
                  <div
                    className={cn(
                      "w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 transition-colors",
                      step > s.id ? "bg-primary text-white" :
                      step === s.id ? "bg-primary text-white" :
                      "bg-gray-100 text-gray-400"
                    )}
                  >
                    {step > s.id ? <Check size={15} /> : s.id}
                  </div>
                  <span className={cn("text-xs font-medium whitespace-nowrap", step === s.id ? "text-primary font-bold" : "text-gray-400")}>
                    {s.label}
                  </span>
                </div>
                {i < STEP_META.length - 1 && (
                  <div className={cn("h-0.5 flex-1 mx-2 mb-5", step > s.id ? "bg-primary" : "bg-gray-100")} />
                )}
              </div>
            ))}
          </div>

          {/* ── Step 1: Informations ── */}
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <h2 className="flex items-center gap-2 text-base font-bold text-gray-800 mb-4">
                  <Info size={16} className="text-primary" /> Informations générales
                </h2>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="ev-title" className={labelCls}>Titre de l&apos;événement{reqStar}</label>
                    <input
                      id="ev-title" type="text" value={s1.title}
                      onChange={(e) => updateS1({ title: e.target.value })}
                      placeholder="Ex. : Journée de reboisement communautaire"
                      aria-invalid={Boolean(errors.title)} aria-describedby={errors.title ? "ev-title-err" : undefined}
                      className={inputBase}
                    />
                    {errors.title && <span id="ev-title-err"><FieldError msg={errors.title} /></span>}
                  </div>
                  <div>
                    <label htmlFor="ev-category" className={labelCls}>Catégorie{reqStar}</label>
                    <div className="relative">
                      <select
                        id="ev-category" value={s1.category}
                        onChange={(e) => updateS1({ category: e.target.value })}
                        aria-invalid={Boolean(errors.category)}
                        className={selectBase}
                      >
                        <option value="">Sélectionner...</option>
                        {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                      </select>
                      <ChevronDown size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                    </div>
                    <FieldError msg={errors.category} />
                  </div>
                </div>

                <div className="mt-4">
                  <label htmlFor="ev-description" className={labelCls}>Description{reqStar}</label>
                  <textarea
                    id="ev-description" rows={4} maxLength={1000} value={s1.description}
                    onChange={(e) => updateS1({ description: e.target.value })}
                    placeholder="Décrivez l'objectif, le contexte et les bénéfices de l'événement..."
                    aria-invalid={Boolean(errors.description)}
                    className={textareaBase}
                  />
                  <div className="flex items-center justify-between mt-1">
                    <FieldError msg={errors.description} />
                    <span className="text-xs text-gray-400 ml-auto">{s1.description.length} / 1 000</span>
                  </div>
                </div>
              </div>

              <div className="border-t border-gray-100 pt-5">
                <h2 className="flex items-center gap-2 text-base font-bold text-gray-800 mb-4">
                  <CalendarDays size={16} className="text-primary" /> Date et lieu
                </h2>

                <div className="grid sm:grid-cols-4 gap-4">
                  <div>
                    <label htmlFor="ev-start-date" className={labelCls}>Date de début{reqStar}</label>
                    <input
                      id="ev-start-date" type="date" value={s1.startDate}
                      onChange={(e) => updateS1({ startDate: e.target.value })}
                      aria-invalid={Boolean(errors.startDate)} className={inputBase}
                    />
                    <FieldError msg={errors.startDate} />
                  </div>
                  <div>
                    <label htmlFor="ev-start-time" className={labelCls}>Heure de début{reqStar}</label>
                    <input
                      id="ev-start-time" type="time" value={s1.startTime}
                      onChange={(e) => updateS1({ startTime: e.target.value })}
                      aria-invalid={Boolean(errors.startTime)} className={inputBase}
                    />
                    <FieldError msg={errors.startTime} />
                  </div>
                  <div>
                    <label htmlFor="ev-end-date" className={labelCls}>
                      Date de fin{!s1.multiDay && reqStar}
                    </label>
                    <input
                      id="ev-end-date" type="date" value={s1.endDate} disabled={s1.multiDay}
                      onChange={(e) => updateS1({ endDate: e.target.value })}
                      aria-invalid={Boolean(errors.endDate)} className={cn(inputBase, s1.multiDay && "opacity-50 cursor-not-allowed")}
                    />
                    <FieldError msg={errors.endDate} />
                  </div>
                  <div>
                    <label htmlFor="ev-end-time" className={labelCls}>
                      Heure de fin{!s1.multiDay && reqStar}
                    </label>
                    <input
                      id="ev-end-time" type="time" value={s1.endTime} disabled={s1.multiDay}
                      onChange={(e) => updateS1({ endTime: e.target.value })}
                      aria-invalid={Boolean(errors.endTime)} className={cn(inputBase, s1.multiDay && "opacity-50 cursor-not-allowed")}
                    />
                    <FieldError msg={errors.endTime} />
                  </div>
                </div>

                <label className="flex items-center gap-2 mt-3 text-sm text-gray-700 cursor-pointer">
                  <input
                    type="checkbox" checked={s1.multiDay}
                    onChange={(e) => updateS1({ multiDay: e.target.checked })}
                    className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary/30"
                  />
                  Événement sur plusieurs jours
                </label>

                {s1.format !== "virtuel" && (
                  <div className="mt-4">
                    <label htmlFor="ev-location" className={labelCls}>Lieu{reqStar}</label>
                    <div className="flex items-center gap-3">
                      <div className="relative flex-1">
                        <MapPin size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                          id="ev-location" type="text" value={s1.location}
                          onChange={(e) => updateS1({ location: e.target.value })}
                          placeholder="Ex. : Bron – Parc de Parilly"
                          aria-invalid={Boolean(errors.location)}
                          className={cn(inputBase, "pl-10")}
                        />
                      </div>
                      <a
                        href={googleMapsSearchUrl(s1.location)}
                        target="_blank" rel="noopener noreferrer"
                        className="flex items-center gap-2 px-4 h-11 border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors flex-shrink-0 whitespace-nowrap"
                      >
                        <MapPin size={14} /> Choisir sur la carte
                      </a>
                    </div>
                    <FieldError msg={errors.location} />
                  </div>
                )}
              </div>

              <div className="border-t border-gray-100 pt-5">
                <h2 className="flex items-center gap-2 text-base font-bold text-gray-800 mb-4">
                  <ImageOff size={16} className="text-primary" /> Image de couverture
                </h2>
                <div className="flex items-start gap-4">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex-1 flex flex-col items-center justify-center gap-2 h-32 border-2 border-dashed border-gray-200 rounded-2xl text-sm text-gray-500 hover:border-primary/40 hover:bg-primary/5 transition-colors"
                  >
                    <Upload size={22} className="text-gray-400" />
                    <span>
                      Déposez une <span className="text-primary font-semibold">image ici</span> ou cliquez pour parcourir
                    </span>
                    <span className="text-xs text-gray-400">Formats : JPG, PNG, WebP – Max. 5 Mo – 16:9 recommandé</span>
                  </button>
                  <input
                    ref={fileInputRef} type="file" accept="image/*" className="hidden"
                    onChange={(e) => handleFileSelect(e.target.files?.[0] ?? null)}
                  />
                  {s1.coverPreview && (
                    <div className="relative w-32 h-32 rounded-2xl overflow-hidden flex-shrink-0 bg-gray-100">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={s1.coverPreview} alt="Aperçu de l'image de couverture" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => updateS1({ coverFile: null, coverPreview: null })}
                        aria-label="Retirer l'image"
                        className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-white shadow flex items-center justify-center text-red-500 hover:bg-red-50 transition-colors"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ── Step 2: Programme ── */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-base font-bold text-gray-800">
                  <ListChecks size={16} className="text-primary" /> Programme de l&apos;événement
                </h2>
                <button
                  type="button" onClick={addScheduleItem}
                  className="flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
                >
                  <Plus size={14} /> Ajouter un créneau
                </button>
              </div>
              <p className="text-sm text-gray-500">
                Optionnel — détaillez le déroulé horaire de la journée pour vos participants.
              </p>

              {s2.schedule.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 border-2 border-dashed border-gray-100 rounded-2xl text-center">
                  <CalendarDays size={28} className="text-gray-200 mb-2" />
                  <p className="text-sm text-gray-400">Aucun créneau pour le moment.</p>
                  <button type="button" onClick={addScheduleItem} className="mt-2 text-sm text-primary font-semibold hover:underline">
                    Ajouter le premier créneau
                  </button>
                </div>
              ) : (
                <ul className="space-y-3">
                  {s2.schedule.map((item, i) => (
                    <li key={i} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                      <input
                        type="time" value={item.startTime}
                        onChange={(e) => updateScheduleItem(i, { startTime: e.target.value })}
                        aria-label={`Heure de début du créneau ${i + 1}`}
                        className="h-10 px-3 rounded-lg border border-gray-200 text-sm w-28 flex-shrink-0 focus:outline-none focus:ring-2 focus:ring-primary/20"
                      />
                      <span className="text-gray-400 text-sm flex-shrink-0">–</span>
                      <input
                        type="time" value={item.endTime ?? ""}
                        onChange={(e) => updateScheduleItem(i, { endTime: e.target.value })}
                        aria-label={`Heure de fin du créneau ${i + 1}`}
                        className="h-10 px-3 rounded-lg border border-gray-200 text-sm w-28 flex-shrink-0 focus:outline-none focus:ring-2 focus:ring-primary/20"
                      />
                      <input
                        type="text" value={item.title}
                        onChange={(e) => updateScheduleItem(i, { title: e.target.value })}
                        placeholder="Ex. : Accueil des participants"
                        aria-label={`Titre du créneau ${i + 1}`}
                        className="h-10 px-3 rounded-lg border border-gray-200 text-sm flex-1 focus:outline-none focus:ring-2 focus:ring-primary/20"
                      />
                      <button
                        type="button" onClick={() => removeScheduleItem(i)}
                        aria-label={`Supprimer le créneau ${i + 1}`}
                        className="p-2 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors flex-shrink-0"
                      >
                        <Trash2 size={14} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* ── Step 3: Inscription ── */}
          {step === 3 && (
            <div className="space-y-6">
              <div>
                <h2 className="flex items-center gap-2 text-base font-bold text-gray-800 mb-4">
                  <Settings2 size={16} className="text-primary" /> Paramètres d&apos;inscription
                </h2>
                <label className="flex items-center justify-between gap-3 p-4 bg-gray-50 rounded-xl cursor-pointer">
                  <div>
                    <p className="text-sm font-semibold text-gray-700">Autoriser les inscriptions</p>
                    <p className="text-xs text-gray-400">Les membres pourront s&apos;inscrire à cet événement.</p>
                  </div>
                  <input
                    type="checkbox" checked={s3.allowRegistrations}
                    onChange={(e) => updateS3({ allowRegistrations: e.target.checked })}
                    className="w-5 h-5 rounded border-gray-300 text-primary focus:ring-primary/30 flex-shrink-0"
                  />
                </label>

                {s3.allowRegistrations && (
                  <div className="mt-4 max-w-xs">
                    <label htmlFor="ev-capacity" className={labelCls}>Capacité (places disponibles)</label>
                    <input
                      id="ev-capacity" type="number" min={1} value={s3.capacity}
                      onChange={(e) => updateS3({ capacity: e.target.value })}
                      placeholder="Laisser vide si illimité"
                      aria-invalid={Boolean(errors.capacity)}
                      className={inputBase}
                    />
                    <FieldError msg={errors.capacity} />
                  </div>
                )}
              </div>

              <div className="border-t border-gray-100 pt-5">
                <label className="flex items-center justify-between gap-3 p-4 bg-gray-50 rounded-xl cursor-pointer">
                  <div>
                    <p className="text-sm font-semibold text-gray-700">Envoyer une notification aux membres</p>
                    <p className="text-xs text-gray-400">Tous les membres approuvés seront notifiés de ce nouvel événement.</p>
                  </div>
                  <input
                    type="checkbox" checked={s3.notifyMembers}
                    onChange={(e) => updateS3({ notifyMembers: e.target.checked })}
                    className="w-5 h-5 rounded border-gray-300 text-primary focus:ring-primary/30 flex-shrink-0"
                  />
                </label>

                <label className="flex items-center justify-between gap-3 p-4 bg-gray-50 rounded-xl cursor-pointer mt-3">
                  <div>
                    <p className="text-sm font-semibold text-gray-700">Publier sur la page d&apos;accueil</p>
                    <p className="text-xs text-gray-400">
                      Rend l&apos;événement visible dès sa création. Sinon il reste en brouillon, modifiable avant publication.
                    </p>
                  </div>
                  <input
                    type="checkbox" checked={s3.isPublished}
                    onChange={(e) => updateS3({ isPublished: e.target.checked })}
                    className="w-5 h-5 rounded border-gray-300 text-primary focus:ring-primary/30 flex-shrink-0"
                  />
                </label>
              </div>
            </div>
          )}

          {/* ── Step 4: Confirmation ── */}
          {step === 4 && (
            <div className="space-y-5">
              <h2 className="flex items-center gap-2 text-base font-bold text-gray-800">
                <Eye size={16} className="text-primary" /> Vérifiez les informations
              </h2>

              <div className="bg-gray-50 rounded-2xl p-5 space-y-3">
                <div className="flex items-start gap-4">
                  {s1.coverPreview ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={s1.coverPreview} alt="" className="w-20 h-20 rounded-xl object-cover flex-shrink-0" />
                  ) : (
                    <div className="w-20 h-20 rounded-xl bg-gray-200 flex items-center justify-center flex-shrink-0">
                      <ImageOff size={20} className="text-gray-400" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="font-bold text-gray-800">{s1.title || "(Sans titre)"}</p>
                    <p className="text-sm text-gray-500 mt-0.5">{s1.category || "Catégorie non renseignée"}</p>
                    <p className="text-sm text-gray-500 mt-1 line-clamp-2">{s1.description}</p>
                  </div>
                </div>

                <dl className="grid sm:grid-cols-2 gap-x-6 gap-y-2 text-sm pt-3 border-t border-gray-200">
                  <div className="flex justify-between sm:block">
                    <dt className="text-gray-400">Date</dt>
                    <dd className="font-medium text-gray-700">{s1.startDate} {s1.startTime}{s1.multiDay ? ` → ${s1.endDate || s1.startDate}` : s1.endDate ? ` – ${s1.endTime}` : ""}</dd>
                  </div>
                  <div className="flex justify-between sm:block">
                    <dt className="text-gray-400">Lieu</dt>
                    <dd className="font-medium text-gray-700">{s1.location || "—"}</dd>
                  </div>
                  <div className="flex justify-between sm:block">
                    <dt className="text-gray-400">Format</dt>
                    <dd className="font-medium text-gray-700">{FORMAT_OPTIONS.find((f) => f.value === s1.format)?.label}</dd>
                  </div>
                  <div className="flex justify-between sm:block">
                    <dt className="text-gray-400">Visibilité</dt>
                    <dd className="font-medium text-gray-700">{VISIBILITY_OPTIONS.find((v) => v.value === s3.visibility)?.label}</dd>
                  </div>
                  <div className="flex justify-between sm:block">
                    <dt className="text-gray-400">Inscriptions</dt>
                    <dd className="font-medium text-gray-700">
                      {s3.allowRegistrations ? (s3.capacity ? `${s3.capacity} places` : "Illimitées") : "Désactivées"}
                    </dd>
                  </div>
                  <div className="flex justify-between sm:block">
                    <dt className="text-gray-400">Programme</dt>
                    <dd className="font-medium text-gray-700">{s2.schedule.length} créneau(x)</dd>
                  </div>
                </dl>
              </div>

              <p className="text-sm text-gray-500">
                {s3.isPublished
                  ? "Cet événement sera visible immédiatement après sa création."
                  : "Cet événement sera créé en brouillon ; vous pourrez le publier plus tard."}
                {s3.notifyMembers && " Une notification sera envoyée aux membres approuvés."}
              </p>
            </div>
          )}

          {/* ── Navigation ── */}
          <div className="flex items-center justify-between mt-8 pt-5 border-t border-gray-100">
            <button
              type="button"
              onClick={() => router.push("/dashboard/evenements")}
              className="px-4 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-100 rounded-xl transition-colors"
            >
              Annuler
            </button>
            <div className="flex items-center gap-3">
              {step > 1 && (
                <button
                  type="button" onClick={goPrev}
                  className="flex items-center gap-2 px-4 py-2.5 border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  <ArrowLeft size={14} /> Précédent
                </button>
              )}
              {step < 4 ? (
                <button
                  type="button" onClick={goNext}
                  className="flex items-center gap-2 px-5 py-2.5 bg-primary text-white text-sm font-semibold rounded-xl hover:bg-primary/90 transition-colors"
                >
                  Suivant <ArrowRight size={14} />
                </button>
              ) : (
                <button
                  type="button" onClick={handleSubmit} disabled={submitting}
                  className="flex items-center gap-2 px-5 py-2.5 bg-primary text-white text-sm font-semibold rounded-xl hover:bg-primary/90 transition-colors disabled:opacity-60"
                >
                  {submitting ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                  Créer l&apos;événement
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── Sidebar ── */}
      <aside className="w-80 flex-shrink-0 space-y-4">
        {step === 1 && (
          <>
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
              <h3 className="flex items-center gap-2 text-sm font-bold text-gray-800 mb-3">
                <CalendarDays size={15} className="text-primary" /> Type d&apos;événement{reqStar}
              </h3>
              <div className="space-y-2">
                {FORMAT_OPTIONS.map((opt) => (
                  <label
                    key={opt.value}
                    className={cn(
                      "flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors",
                      s1.format === opt.value ? "border-primary bg-primary/5" : "border-gray-200 hover:bg-gray-50"
                    )}
                  >
                    <input
                      type="radio" name="format" value={opt.value} checked={s1.format === opt.value}
                      onChange={() => updateS1({ format: opt.value })}
                      className="mt-0.5 w-4 h-4 text-primary focus:ring-primary/30"
                    />
                    <opt.icon size={16} className="text-primary mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-sm font-semibold text-gray-700">{opt.label}</p>
                      <p className="text-xs text-gray-400">{opt.help}</p>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
              <h3 className="flex items-center gap-2 text-sm font-bold text-gray-800 mb-3">
                <Eye size={15} className="text-primary" /> Visibilité
              </h3>
              <div className="space-y-2">
                {VISIBILITY_OPTIONS.map((opt) => (
                  <label
                    key={opt.value}
                    className={cn(
                      "flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors",
                      s3.visibility === opt.value ? "border-primary bg-primary/5" : "border-gray-200 hover:bg-gray-50"
                    )}
                  >
                    <input
                      type="radio" name="visibility" value={opt.value} checked={s3.visibility === opt.value}
                      onChange={() => updateS3({ visibility: opt.value })}
                      className="mt-0.5 w-4 h-4 text-primary focus:ring-primary/30"
                    />
                    <opt.icon size={16} className="text-primary mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-sm font-semibold text-gray-700">{opt.label}</p>
                      <p className="text-xs text-gray-400">{opt.help}</p>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          </>
        )}

        <div className="bg-amber-50 border border-amber-100 rounded-2xl p-5">
          <h3 className="flex items-center gap-2 text-sm font-bold text-amber-800 mb-2">
            <Lightbulb size={15} /> Conseils
          </h3>
          <ul className="space-y-1.5 text-xs text-amber-700">
            <li>Utilisez un titre clair et attractif.</li>
            <li>Précisez bien la date, le lieu et le programme.</li>
            <li>Ajoutez une image représentative.</li>
            <li>Choisissez la bonne visibilité.</li>
          </ul>
        </div>
      </aside>
    </div>
  );
}
