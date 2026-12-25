"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, ChevronDown, Loader2, Mail, Send } from "lucide-react";
import {
  CONTACT_MESSAGE_MAX, CONTACT_SUBJECTS, contactFieldErrors, contactSchema, type ContactField,
} from "@/lib/contact";
import { getToken } from "@/lib/api";
import { cn } from "@/lib/utils";

interface ContactFormProps {
  defaultSubject: string;
  defaultName: string;
  defaultEmail: string;
}

type Status = "idle" | "loading" | "success";

const inputCls =
  "w-full rounded-lg border bg-white px-4 py-2.5 text-[15px] text-gray-900 outline-none transition-colors placeholder:text-gray-500 focus:border-primary focus:ring-2 focus:ring-primary/20";
const FIELD_ORDER: ContactField[] = ["subject", "name", "email", "message", "consent"];

function Required() {
  return <span className="text-red-600" aria-hidden="true"> *</span>;
}

export default function ContactForm({ defaultSubject, defaultName, defaultEmail }: ContactFormProps) {
  const empty = { subject: defaultSubject, name: defaultName, email: defaultEmail, message: "", consent: false, website: "" };
  const [values, setValues] = useState(empty);
  const [errors, setErrors] = useState<Partial<Record<ContactField, string>>>({});
  const [status, setStatus] = useState<Status>("idle");
  const [formError, setFormError] = useState("");
  const formRef = useRef<HTMLFormElement>(null);

  const set = <K extends keyof typeof values>(key: K, value: (typeof values)[K]) => {
    setValues((v) => ({ ...v, [key]: value }));
    if (errors[key as ContactField]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const showErrors = (fieldErrors: Partial<Record<ContactField, string>>) => {
    setErrors(fieldErrors);
    const first = FIELD_ORDER.find((f) => fieldErrors[f]);
    if (first) formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    const parsed = contactSchema.safeParse(values);
    if (!parsed.success) return showErrors(contactFieldErrors(parsed.error));

    setStatus("loading");
    try {
      const token = getToken();
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify(values),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatus("idle");
        if (data.fields) showErrors(data.fields);
        setFormError(data.error ?? "Une erreur est survenue. Réessayez plus tard.");
        return;
      }
      setStatus("success");
    } catch {
      setStatus("idle");
      setFormError("Connexion impossible. Vérifiez votre réseau et réessayez.");
    }
  }

  const describe = (field: ContactField) => (errors[field] ? `${field}-error` : undefined);
  const fieldError = (field: ContactField) =>
    errors[field] && (
      <p id={`${field}-error`} className="mt-1 text-sm text-red-600">{errors[field]}</p>
    );

  return (
    <section aria-labelledby="contact-form-title" className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
      <h2 id="contact-form-title" className="mb-5 flex items-center gap-4 text-2xl font-bold text-gray-900">
        <Mail size={32} strokeWidth={1.75} className="text-primary" aria-hidden="true" /> Envoyez-nous un message
      </h2>

      {status === "success" ? (
        <div role="status" className="rounded-lg border border-green-200 bg-green-50 p-6 text-center">
          <CheckCircle2 size={40} className="mx-auto mb-3 text-green-700" aria-hidden="true" />
          <p className="text-lg font-bold text-green-900">Merci, votre message a bien été envoyé.</p>
          <p className="mt-1 text-green-900">Nous vous répondrons à l&apos;adresse {values.email}.</p>
          <button
            type="button"
            onClick={() => { setValues({ ...empty, message: "" }); setStatus("idle"); }}
            className="mt-5 rounded-lg border border-primary px-5 py-2 font-semibold text-primary hover:bg-[#E8F3F1]"
          >
            Envoyer un autre message
          </button>
        </div>
      ) : (
        <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-4">
          {formError && (
            <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              <AlertCircle size={18} className="mt-0.5 flex-shrink-0" aria-hidden="true" /> {formError}
            </div>
          )}

          <div>
            <label htmlFor="contact-subject" className="mb-1.5 block font-semibold text-gray-900">Objet<Required /></label>
            <div className="relative">
              <select
                id="contact-subject" name="subject" required value={values.subject}
                onChange={(e) => set("subject", e.target.value)}
                aria-invalid={!!errors.subject} aria-describedby={describe("subject")}
                className={cn(inputCls, "appearance-none pr-10", errors.subject ? "border-red-500" : "border-gray-300", !values.subject && "text-gray-600")}
              >
                <option value="" disabled>Choisissez un sujet</option>
                {CONTACT_SUBJECTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
              <ChevronDown size={18} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-gray-700" aria-hidden="true" />
            </div>
            {fieldError("subject")}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-6">
            <div>
              <label htmlFor="contact-name" className="mb-1.5 block font-semibold text-gray-900">Nom complet<Required /></label>
              <input
                id="contact-name" name="name" required autoComplete="name" maxLength={100} placeholder="Votre nom"
                value={values.name} onChange={(e) => set("name", e.target.value)}
                aria-invalid={!!errors.name} aria-describedby={describe("name")}
                className={cn(inputCls, errors.name ? "border-red-500" : "border-gray-300")}
              />
              {fieldError("name")}
            </div>
            <div>
              <label htmlFor="contact-email" className="mb-1.5 block font-semibold text-gray-900">E-mail<Required /></label>
              <div className="relative">
                <Mail size={20} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-primary" aria-hidden="true" />
                <input
                  id="contact-email" name="email" type="email" required autoComplete="email" maxLength={200} placeholder="votre@email.fr"
                  value={values.email} onChange={(e) => set("email", e.target.value)}
                  aria-invalid={!!errors.email} aria-describedby={describe("email")}
                  className={cn(inputCls, "pl-12", errors.email ? "border-red-500" : "border-gray-300")}
                />
              </div>
              {fieldError("email")}
            </div>
          </div>

          <div>
            <label htmlFor="contact-message" className="mb-1.5 block font-semibold text-gray-900">Votre message<Required /></label>
            <textarea
              id="contact-message" name="message" required rows={5} maxLength={CONTACT_MESSAGE_MAX} placeholder="Écrivez votre message..."
              value={values.message} onChange={(e) => set("message", e.target.value)}
              aria-invalid={!!errors.message} aria-describedby={cn(describe("message"), "message-count")}
              className={cn(inputCls, "resize-y", errors.message ? "border-red-500" : "border-gray-300")}
            />
            <div className="flex justify-between gap-4">
              {fieldError("message") || <span />}
              <p id="message-count" className="mt-1 text-sm text-gray-600">
                {values.message.length} / {CONTACT_MESSAGE_MAX.toLocaleString("fr-FR")}
              </p>
            </div>
          </div>

          <div className="absolute -left-[9999px]" aria-hidden="true">
            <label htmlFor="contact-website">Site web</label>
            <input id="contact-website" name="website" tabIndex={-1} autoComplete="off" value={values.website} onChange={(e) => set("website", e.target.value)} />
          </div>

          <div>
            <div className="flex items-start gap-3">
              <input
                id="contact-consent" name="consent" type="checkbox" required checked={values.consent}
                onChange={(e) => set("consent", e.target.checked)}
                aria-invalid={!!errors.consent} aria-describedby={describe("consent")}
                className="mt-0.5 h-5 w-5 flex-shrink-0 cursor-pointer rounded border-gray-400 accent-primary"
              />
              <label htmlFor="contact-consent" className="cursor-pointer text-[15px] text-gray-900">
                J&apos;accepte que mes données soient utilisées pour traiter ma demande, conformément à la{" "}
                <Link href="/confidentialite" className="text-primary underline">Politique de confidentialité</Link>.
                <span className="text-red-600" aria-hidden="true"> *</span>
              </label>
            </div>
            {fieldError("consent")}
          </div>

          <div className="flex flex-col-reverse gap-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-gray-700"><span className="text-red-600">*</span> Champs obligatoires</p>
            <button
              type="submit" disabled={status === "loading"}
              className="inline-flex items-center justify-center gap-3 rounded-lg bg-primary px-10 py-3 font-semibold text-white transition-colors hover:bg-primary/90 disabled:opacity-70"
            >
              {status === "loading" ? <Loader2 size={20} className="animate-spin" aria-hidden="true" /> : <Send size={20} aria-hidden="true" />}
              {status === "loading" ? "Envoi en cours…" : "Envoyer le message"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
