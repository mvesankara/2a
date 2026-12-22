"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle, ArrowLeft, CalendarDays, Check, CheckCircle2, Coins, Copy, CreditCard,
  Heart, Landmark, Loader2, Lock,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  DONATION_METHOD_LABELS, DONATION_PRESETS_EUR, amountError, formatEuros, isMethodAvailable,
  parseAmountToCents, type BankDetails, type DonationField, type DonationFrequency, type DonationMethod,
} from "@/lib/donations";

interface DonationResult {
  reference: string;
  amountCents: number;
  frequency: DonationFrequency;
  email: string;
  wantsReceipt: boolean;
  bank: BankDetails | null;
  emailSent: boolean;
}

interface Props {
  defaultName: string;
  defaultEmail: string;
  isLoggedIn: boolean;
  initialAmountEur: number | null;
  initialFrequency: DonationFrequency;
}

type Step = "choose" | "details" | "done";
type Errors = Partial<Record<DonationField, string>>;

function PayPalMark() {
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
      <path fill="#003087" d="M8.3 21H4.6a.5.5 0 0 1-.5-.6L6.8 3.5A1 1 0 0 1 7.8 2.7h6.1c3.3 0 5.1 1.7 4.6 4.6-.6 3.6-3 5.3-6.4 5.3H9.9l-1 6.1-.6 2.3z" />
      <path fill="#009CDE" d="M19.4 8.1c-.6 3.7-3.1 5.6-6.7 5.6h-1.6l-1.1 6.9a.5.5 0 0 1-.5.4H6.9l.2-1.3 1.1-6.9.1-.4h2.3c3.6 0 6.1-1.8 6.8-5.6.1-.4.1-.8.1-1.1 1.4.5 2.2 1.4 1.9 2.4z" />
    </svg>
  );
}

const METHOD_ICONS: Record<DonationMethod, React.ReactNode> = {
  carte: <CreditCard size={28} strokeWidth={1.6} className="text-primary" aria-hidden="true" />,
  paypal: <PayPalMark />,
  virement: <Landmark size={28} strokeWidth={1.6} className="text-primary" aria-hidden="true" />,
};

const inputCls =
  "w-full rounded-lg border bg-white px-4 py-3 text-gray-900 outline-none transition-colors placeholder:text-gray-500 focus:border-primary focus:ring-2 focus:ring-primary/20";

export default function DonationForm({ defaultName, defaultEmail, isLoggedIn, initialAmountEur, initialFrequency }: Props) {
  const isPreset = (v: number | null): v is (typeof DONATION_PRESETS_EUR)[number] =>
    v !== null && (DONATION_PRESETS_EUR as readonly number[]).includes(v);

  const [step, setStep] = useState<Step>("choose");
  const [frequency, setFrequency] = useState<DonationFrequency>(initialFrequency);
  const [preset, setPreset] = useState<number | null>(initialAmountEur === null ? 50 : isPreset(initialAmountEur) ? initialAmountEur : null);
  const [custom, setCustom] = useState(initialAmountEur !== null && !isPreset(initialAmountEur) ? String(initialAmountEur) : "");
  const [method, setMethod] = useState<DonationMethod>("virement");
  const [name, setName] = useState(defaultName);
  const [email, setEmail] = useState(defaultEmail);
  const [wantsReceipt, setWantsReceipt] = useState(false);
  const [receiptAddress, setReceiptAddress] = useState("");
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<DonationResult | null>(null);
  const [copied, setCopied] = useState(false);
  const cardRef = useRef<HTMLElement>(null);

  const amountCents = custom.trim() ? parseAmountToCents(custom) : preset !== null ? preset * 100 : null;
  const amountValid = amountError(amountCents) === null;
  const amountLabel = amountValid ? `${formatEuros(amountCents!)}${frequency === "mensuel" ? " / mois" : ""}` : "";

  function focusField(field: DonationField) {
    const id = { amount: "donation-custom-amount", name: "donation-name", email: "donation-email", receiptAddress: "donation-address", consent: "donation-consent", method: "donation-method-virement", frequency: "donation-frequency-ponctuel" }[field];
    requestAnimationFrame(() => document.getElementById(id)?.focus());
  }

  function goToDetails() {
    const error = amountError(amountCents);
    if (error) {
      setErrors({ amount: error });
      focusField("amount");
      return;
    }
    setErrors({});
    setFormError(null);
    setStep("details");
    focusField("name");
  }

  function validateDetails(): Errors {
    const e: Errors = {};
    if (name.trim().length < 2) e.name = "Indiquez votre nom (2 caractères minimum).";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) e.email = "Adresse e-mail invalide.";
    if (wantsReceipt && receiptAddress.trim().length < 10) e.receiptAddress = "L'adresse postale est nécessaire pour établir le reçu fiscal.";
    if (!consent) e.consent = "Votre accord est nécessaire pour enregistrer le don.";
    return e;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    const local = validateDetails();
    if (Object.keys(local).length > 0) {
      setErrors(local);
      focusField(Object.keys(local)[0] as DonationField);
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch("/api/donations", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({
          amount: custom.trim() || String(preset), frequency, method, name, email,
          wantsReceipt, receiptAddress, consent, website,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const fields: Errors = data.fields ?? {};
        setErrors(fields);
        setFormError(data.error ?? "Une erreur est survenue. Réessayez plus tard.");
        // Une erreur sur le montant ou le mode de paiement se corrige à l'étape précédente.
        if (fields.amount || fields.method || fields.frequency) setStep("choose");
        const first = Object.keys(fields)[0] as DonationField | undefined;
        if (first) focusField(first);
        return;
      }
      setResult(data);
      setStep("done");
      cardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch {
      setFormError("Connexion impossible. Vérifiez votre réseau et réessayez.");
    } finally {
      setSubmitting(false);
    }
  }

  async function copyReference() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.reference);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* presse-papiers indisponible : la référence reste lisible à l'écran */
    }
  }

  function restart() {
    setResult(null);
    setConsent(false);
    setStep("choose");
  }

  const errorText = (field: DonationField) =>
    errors[field] && <p id={`donation-${field}-error`} className="mt-1.5 text-sm text-red-600">{errors[field]}</p>;
  const describedBy = (field: DonationField) => (errors[field] ? `donation-${field}-error` : undefined);

  return (
    <section
      ref={cardRef}
      aria-labelledby="donation-title"
      className="scroll-mt-24 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <h2 id="donation-title" className="mb-5 flex items-center gap-3 text-2xl font-bold text-gray-900 sm:text-3xl">
        <Heart size={32} strokeWidth={1.75} className="text-primary" aria-hidden="true" /> Je fais un don
      </h2>

      {formError && step !== "done" && (
        <div role="alert" className="mb-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle size={18} className="mt-0.5 flex-shrink-0" aria-hidden="true" /> {formError}
        </div>
      )}

      {step === "choose" && (
        <div className="space-y-6">
          {/* Fréquence */}
          <div role="radiogroup" aria-label="Fréquence du don" className="grid grid-cols-2 rounded-xl border border-gray-200 p-0.5">
            {([
              { value: "ponctuel", label: "Don ponctuel", Icon: Coins },
              { value: "mensuel", label: "Don mensuel", Icon: CalendarDays },
            ] as const).map(({ value, label, Icon }) => (
              <button
                key={value}
                id={`donation-frequency-${value}`}
                type="button"
                role="radio"
                aria-checked={frequency === value}
                onClick={() => setFrequency(value)}
                className={cn(
                  "flex items-center justify-center gap-2.5 rounded-lg px-3 py-3 font-semibold transition-colors sm:gap-4",
                  frequency === value ? "bg-primary text-white" : "text-gray-900 hover:bg-gray-50",
                )}
              >
                <Icon size={24} strokeWidth={1.75} className={frequency === value ? "text-white" : "text-primary"} aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>

          {/* Montant */}
          <fieldset>
            <legend className="mb-3 text-lg font-bold text-gray-900">Choisissez un montant</legend>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-[repeat(4,minmax(0,1fr))_minmax(0,1.6fr)] sm:items-end">
              {DONATION_PRESETS_EUR.map((v) => {
                const active = !custom.trim() && preset === v;
                return (
                  <button
                    key={v}
                    type="button"
                    aria-pressed={active}
                    onClick={() => { setPreset(v); setCustom(""); setErrors((e) => ({ ...e, amount: undefined })); }}
                    className={cn(
                      "h-[52px] rounded-lg border-2 text-lg font-bold transition-colors",
                      active ? "border-primary bg-[#E8F3F1] text-primary" : "border-gray-200 text-gray-900 hover:border-primary/40",
                    )}
                  >
                    {v} €
                  </button>
                );
              })}
              <div className="col-span-2 sm:col-span-1">
                <label htmlFor="donation-custom-amount" className="mb-1.5 block text-sm font-medium text-gray-800">Autre montant</label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-600" aria-hidden="true">€</span>
                  <input
                    id="donation-custom-amount"
                    inputMode="decimal"
                    autoComplete="off"
                    maxLength={10}
                    value={custom}
                    onChange={(e) => { setCustom(e.target.value); setErrors((er) => ({ ...er, amount: undefined })); }}
                    aria-invalid={!!errors.amount}
                    aria-describedby={describedBy("amount")}
                    className={cn(inputCls, "h-[52px] pl-9", errors.amount ? "border-red-500" : custom.trim() ? "border-primary" : "border-gray-300")}
                  />
                </div>
              </div>
            </div>
            {errorText("amount")}
          </fieldset>

          {/* Mode de paiement */}
          <fieldset>
            <legend className="mb-3 flex items-center gap-3 text-lg font-bold text-gray-900">
              <Lock size={24} strokeWidth={1.75} className="text-primary" aria-hidden="true" /> Mode de paiement sécurisé
            </legend>
            <div role="radiogroup" aria-label="Mode de paiement" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {(["carte", "paypal", "virement"] as const).map((m) => {
                const available = isMethodAvailable(m);
                const active = method === m;
                return (
                  <button
                    key={m}
                    id={`donation-method-${m}`}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    aria-disabled={!available}
                    onClick={() => available && setMethod(m)}
                    className={cn(
                      "relative flex min-h-[64px] items-center gap-3 rounded-xl border-2 px-4 py-3 text-left font-semibold transition-colors",
                      active ? "border-primary bg-[#E8F3F1] text-gray-900" : "border-gray-200 text-gray-900",
                      available ? "hover:border-primary/40" : "cursor-not-allowed opacity-60",
                    )}
                  >
                    {METHOD_ICONS[m]}
                    <span className="flex-1 leading-tight">
                      {DONATION_METHOD_LABELS[m]}
                      {!available && <span className="block text-xs font-medium text-gray-500">Bientôt disponible</span>}
                    </span>
                    {active && (
                      <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-primary text-white" aria-hidden="true">
                        <Check size={16} strokeWidth={3} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            {errorText("method")}
          </fieldset>

          <button
            type="button"
            onClick={goToDetails}
            className="flex w-full items-center justify-center gap-3 rounded-xl bg-primary px-6 py-4 text-lg font-bold text-white transition-colors hover:bg-primary-light"
          >
            <Heart size={24} aria-hidden="true" />
            {amountValid ? `Faire un don de ${amountLabel}` : "Faire un don"}
          </button>
          <p className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-sm text-gray-700">
            <span className="inline-flex items-center gap-2"><Lock size={16} aria-hidden="true" /> Connexion 100 % sécurisée (SSL)</span>
            <span aria-hidden="true" className="hidden sm:inline">|</span>
            <span>Reçu fiscal sur demande</span>
          </p>
        </div>
      )}

      {step === "details" && (
        <form onSubmit={submit} noValidate className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#E8F3F1] px-4 py-3">
            <p className="text-gray-900">
              <span className="font-bold">{amountLabel}</span>
              <span className="text-gray-700"> · {frequency === "mensuel" ? "Don mensuel" : "Don ponctuel"} · {DONATION_METHOD_LABELS[method]}</span>
            </p>
            <button type="button" onClick={() => setStep("choose")} className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
              <ArrowLeft size={16} aria-hidden="true" /> Modifier
            </button>
          </div>

          <h3 className="text-lg font-bold text-gray-900">Vos coordonnées</h3>
          {!isLoggedIn && (
            <p className="text-sm text-gray-600">
              Déjà membre ?{" "}
              <Link href="/login?redirect=/don" className="font-semibold text-primary underline">Connectez-vous</Link>{" "}
              pour pré-remplir vos coordonnées.
            </p>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="donation-name" className="mb-1.5 block font-semibold text-gray-900">Nom complet<span className="text-red-600"> *</span></label>
              <input
                id="donation-name" autoComplete="name" maxLength={100} value={name}
                onChange={(e) => setName(e.target.value)}
                aria-invalid={!!errors.name} aria-describedby={describedBy("name")}
                className={cn(inputCls, errors.name ? "border-red-500" : "border-gray-300")}
              />
              {errorText("name")}
            </div>
            <div>
              <label htmlFor="donation-email" className="mb-1.5 block font-semibold text-gray-900">E-mail<span className="text-red-600"> *</span></label>
              <input
                id="donation-email" type="email" autoComplete="email" maxLength={254} value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={!!errors.email} aria-describedby={describedBy("email")}
                className={cn(inputCls, errors.email ? "border-red-500" : "border-gray-300")}
              />
              {errorText("email")}
            </div>
          </div>

          <div>
            <label className="flex items-start gap-3 text-gray-900">
              <input
                type="checkbox" checked={wantsReceipt} onChange={(e) => setWantsReceipt(e.target.checked)}
                className="mt-1 h-5 w-5 flex-shrink-0 rounded border-gray-400 accent-primary"
              />
              Je souhaite recevoir un reçu fiscal
            </label>
            {wantsReceipt && (
              <div className="mt-3">
                <label htmlFor="donation-address" className="mb-1.5 block font-semibold text-gray-900">Adresse postale<span className="text-red-600"> *</span></label>
                <textarea
                  id="donation-address" rows={2} maxLength={300} autoComplete="street-address" value={receiptAddress}
                  onChange={(e) => setReceiptAddress(e.target.value)}
                  placeholder="N° et rue, code postal, ville, pays"
                  aria-invalid={!!errors.receiptAddress} aria-describedby={describedBy("receiptAddress")}
                  className={cn(inputCls, "resize-y", errors.receiptAddress ? "border-red-500" : "border-gray-300")}
                />
                {errorText("receiptAddress")}
              </div>
            )}
          </div>

          {/* Pot de miel anti-robots, invisible pour les humains et les lecteurs d'écran. */}
          <div aria-hidden="true" className="absolute left-[-9999px] h-px w-px overflow-hidden">
            <label htmlFor="donation-website">Site web</label>
            <input id="donation-website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
          </div>

          <div>
            <label className="flex items-start gap-3 text-sm text-gray-900">
              <input
                id="donation-consent" type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)}
                aria-invalid={!!errors.consent} aria-describedby={describedBy("consent")}
                className="mt-0.5 h-5 w-5 flex-shrink-0 rounded border-gray-400 accent-primary"
              />
              <span>
                J&apos;accepte que mes données soient utilisées pour traiter mon don et, le cas échéant, établir mon reçu fiscal,
                conformément à la <Link href="/confidentialite" className="text-primary underline">politique de confidentialité</Link>.
                <span className="text-red-600"> *</span>
              </span>
            </label>
            {errorText("consent")}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-3 rounded-xl bg-primary px-6 py-4 text-lg font-bold text-white transition-colors hover:bg-primary-light disabled:opacity-70"
          >
            {submitting ? <Loader2 size={22} className="animate-spin" aria-hidden="true" /> : <Heart size={22} aria-hidden="true" />}
            {submitting ? "Enregistrement…" : `Confirmer mon don de ${amountLabel}`}
          </button>
          <p className="text-center text-sm text-gray-600"><span className="text-red-600">*</span> Champs obligatoires</p>
        </form>
      )}

      {step === "done" && result && (
        <div role="status" className="space-y-5">
          <div className="rounded-xl border border-green-200 bg-green-50 p-5 text-center">
            <CheckCircle2 size={44} className="mx-auto mb-2 text-green-700" aria-hidden="true" />
            <p className="text-xl font-bold text-green-900">Merci pour votre générosité !</p>
            <p className="mt-1 text-green-900">
              Votre promesse de {result.frequency === "mensuel" ? "don mensuel" : "don"} de{" "}
              <strong>{formatEuros(result.amountCents)}{result.frequency === "mensuel" ? " / mois" : ""}</strong> est enregistrée.
            </p>
          </div>

          <div>
            <h3 className="mb-2 text-lg font-bold text-gray-900">
              Finalisez par {result.frequency === "mensuel" ? "un virement permanent" : "virement"}
            </h3>
            <p className="text-gray-700">Indiquez impérativement cette référence dans le libellé du virement :</p>
            <div className="mt-2 flex items-center gap-3">
              <code className="rounded-lg bg-gray-100 px-4 py-2 text-xl font-bold tracking-wider text-gray-900">{result.reference}</code>
              <button type="button" onClick={copyReference} className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
                <Copy size={16} aria-hidden="true" /> {copied ? "Copiée !" : "Copier"}
              </button>
            </div>
          </div>

          {result.bank ? (
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 rounded-xl border border-gray-200 p-4 text-gray-900">
              <dt className="font-semibold">Titulaire</dt><dd>{result.bank.holder}</dd>
              <dt className="font-semibold">IBAN</dt><dd className="break-all font-mono">{result.bank.iban}</dd>
              {result.bank.bic && (<><dt className="font-semibold">BIC</dt><dd className="font-mono">{result.bank.bic}</dd></>)}
            </dl>
          ) : (
            <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900">
              Nos coordonnées bancaires vous seront envoyées à <strong>{result.email}</strong> sous 48 h.
            </p>
          )}

          <p className="text-sm text-gray-600">
            {result.emailSent
              ? `Un récapitulatif a été envoyé à ${result.email}. `
              : "Notez bien votre référence : le récapitulatif par e-mail n'a pas pu être envoyé. "}
            {result.wantsReceipt && "Votre reçu fiscal vous sera adressé dès réception du versement."}
          </p>
          <button type="button" onClick={restart} className="rounded-lg border border-primary px-5 py-2 font-semibold text-primary hover:bg-[#E8F3F1]">
            Faire un autre don
          </button>
        </div>
      )}
    </section>
  );
}
