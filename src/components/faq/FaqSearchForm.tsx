"use client";

import Form from "next/form";
import { useFormStatus } from "react-dom";
import { Loader2, Search } from "lucide-react";
import { FAQ_QUERY_MAX } from "@/lib/faq";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="flex h-[52px] flex-shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-6 text-lg font-bold text-white transition-colors hover:bg-primary-light disabled:opacity-80 sm:px-10"
    >
      {pending && <Loader2 size={18} className="animate-spin" aria-hidden="true" />}
      Rechercher
    </button>
  );
}

/** Recherche en GET (/faq?q=…) : fonctionne sans JavaScript et produit des liens partageables. */
export default function FaqSearchForm({ defaultQuery }: { defaultQuery: string }) {
  return (
    <Form action="/faq" role="search" className="flex flex-col gap-3 sm:flex-row">
      <label htmlFor="faq-q" className="sr-only">Rechercher une question</label>
      <div className="relative flex-1">
        <Search size={24} className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-primary" aria-hidden="true" />
        <input
          id="faq-q"
          name="q"
          type="search"
          defaultValue={defaultQuery}
          maxLength={FAQ_QUERY_MAX}
          placeholder="Rechercher une question (ex. : adhésion, cotisation, projet…)"
          className="h-[52px] w-full rounded-lg border-2 border-gray-200 bg-white pl-14 pr-4 text-gray-900 outline-none placeholder:text-gray-600 focus:border-primary focus:ring-2 focus:ring-primary/20"
        />
      </div>
      <SubmitButton />
    </Form>
  );
}
