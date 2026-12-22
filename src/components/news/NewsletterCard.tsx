"use client";

import Link from "next/link";
import { Bell, CheckCircle2, Loader2, Mail } from "lucide-react";
import { useNewsletter } from "@/hooks/useNewsletter";

export default function NewsletterCard() {
  const { email, setEmail, status, message, handleSubmit } = useNewsletter();

  return (
    <section aria-labelledby="newsletter-title" className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <h2 id="newsletter-title" className="mb-3 flex items-center gap-4 text-xl font-bold text-gray-900">
        <Bell size={24} strokeWidth={1.75} className="text-primary" aria-hidden="true" /> Restez informé
      </h2>
      <p className="mb-4 text-[15px] text-gray-700">Recevez nos actualités et événements par e-mail.</p>

      {status === "success" ? (
        <p role="status" className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-800">
          {message}
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <Mail size={20} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-primary" aria-hidden="true" />
            <input
              type="email"
              required
              autoComplete="email"
              aria-label="Votre adresse e-mail"
              aria-invalid={status === "error"}
              aria-describedby={status === "error" ? "newsletter-error" : undefined}
              placeholder="Votre adresse e-mail"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-gray-200 py-2.5 pl-12 pr-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
          {status === "error" && <p id="newsletter-error" role="alert" className="text-sm text-red-600">{message}</p>}
          <button
            type="submit"
            disabled={status === "loading"}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary py-2.5 font-semibold text-white transition-colors hover:bg-primary/90 disabled:opacity-70"
          >
            {status === "loading" && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
            S&apos;abonner à la newsletter
          </button>
        </form>
      )}

      <p className="mt-4 flex gap-3 text-[13px] text-gray-700">
        <CheckCircle2 size={20} className="flex-shrink-0 text-primary" aria-hidden="true" />
        <span>
          En vous inscrivant, vous acceptez notre{" "}
          <Link href="/confidentialite" className="text-primary underline">Politique de confidentialité</Link>.
        </span>
      </p>
    </section>
  );
}
